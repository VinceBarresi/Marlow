import { randomBytes } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type pg from "pg";
import { refundPaymentIntent } from "./payments-client.js";

type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "staff" | "admin";
};

type Deps = {
  pool: pg.Pool;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<SessionUser | null>;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function newId() {
  return randomBytes(12).toString("hex");
}

function staff(user: SessionUser) {
  return user.role === "staff" || user.role === "admin";
}

type AddressInput = {
  name?: string;
  line1?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
};

function readAddress(body: AddressInput | undefined) {
  const name = text(body?.name);
  const line1 = text(body?.line1);
  const city = text(body?.city);
  const region = text(body?.region);
  const postalCode = text(body?.postalCode);
  const country = text(body?.country) || "US";
  if (!name || !line1 || !city || !region || !postalCode) return null;
  return { name, line1, city, region, postalCode, country };
}

export async function notifyRestock(db: pg.Pool | pg.PoolClient, sku: string, name: string) {
  const waiting = await db.query<{ user_id: string }>(
    `select user_id::text from stock_alerts where sku = $1 and notified_at is null`,
    [sku],
  );
  for (const row of waiting.rows) {
    await db.query(
      `insert into notifications (id, user_id, kind, title, body, sku)
       values ($1, $2, 'back_in_stock', $3, $4, $5)`,
      [
        newId(),
        row.user_id,
        `${name} is back in stock`,
        `${name} (${sku}) is available again.`,
        sku,
      ],
    );
    await db.query(`update stock_alerts set notified_at = now() where user_id = $1 and sku = $2`, [
      row.user_id,
      sku,
    ]);
  }
  return waiting.rowCount ?? 0;
}

export async function registerShopFeatures(app: FastifyInstance, { pool, requireUser }: Deps) {
  app.get("/api/addresses", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const result = await pool.query(
      `select id, name, line1, city, region, postal_code, country, is_default
       from addresses where user_id = $1
       order by is_default desc, created_at`,
      [user.id],
    );
    return {
      addresses: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        line1: row.line1,
        city: row.city,
        region: row.region,
        postalCode: row.postal_code,
        country: row.country,
        isDefault: row.is_default,
      })),
    };
  });

  app.post<{ Body: AddressInput }>("/api/addresses", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const address = readAddress(request.body);
    if (!address) {
      return reply
        .code(400)
        .send({ error: "Name, street, city, region, and postal code are required." });
    }
    const existing = await pool.query<{ total: number }>(
      `select count(*)::int as total from addresses where user_id = $1`,
      [user.id],
    );
    const isDefault = (existing.rows[0]?.total ?? 0) === 0;
    const id = newId();
    await pool.query(
      `insert into addresses (id, user_id, name, line1, city, region, postal_code, country, is_default)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        user.id,
        address.name,
        address.line1,
        address.city,
        address.region,
        address.postalCode,
        address.country,
        isDefault,
      ],
    );
    return reply.code(201).send({
      address: { id, ...address, isDefault },
    });
  });

  app.post<{ Params: { id: string } }>("/api/addresses/:id/default", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const client = await pool.connect();
    try {
      await client.query("begin");
      const owned = await client.query(
        `select id from addresses where id = $1 and user_id = $2 for update`,
        [request.params.id, user.id],
      );
      if (!owned.rows[0]) {
        await client.query("rollback");
        return reply.code(404).send({ error: "Address not found." });
      }
      await client.query(`update addresses set is_default = false where user_id = $1`, [user.id]);
      await client.query(`update addresses set is_default = true where id = $1`, [
        request.params.id,
      ]);
      await client.query("commit");
      return { id: request.params.id, isDefault: true };
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  });

  app.delete<{ Params: { id: string } }>("/api/addresses/:id", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const removed = await pool.query<{ is_default: boolean }>(
      `delete from addresses where id = $1 and user_id = $2 returning is_default`,
      [request.params.id, user.id],
    );
    const row = removed.rows[0];
    if (!row) return reply.code(404).send({ error: "Address not found." });
    if (row.is_default) {
      await pool.query(
        `update addresses set is_default = true
         where id = (
           select id from addresses where user_id = $1 order by created_at limit 1
         )`,
        [user.id],
      );
    }
    return { id: request.params.id, deleted: true };
  });

  app.get<{ Params: { sku: string } }>("/api/products/:sku/reviews", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const includeHidden = staff(user);
    const summary = await pool.query<{ average: string | null; count: number }>(
      `select round(avg(rating)::numeric, 2)::text as average, count(*)::int as count
       from product_reviews
       where sku = $1 and hidden = false`,
      [request.params.sku],
    );
    const list = await pool.query(
      `select r.id, r.rating, r.body, r.hidden, r.created_at, u.name
       from product_reviews r
       join users u on u.id = r.user_id
       where r.sku = $1 and ($2::boolean or r.hidden = false)
       order by r.created_at desc`,
      [request.params.sku, includeHidden],
    );
    return {
      average: summary.rows[0]?.average === null ? null : Number(summary.rows[0]?.average),
      count: summary.rows[0]?.count ?? 0,
      reviews: list.rows.map((row) => ({
        id: row.id,
        rating: row.rating,
        body: row.body,
        author: row.name,
        hidden: row.hidden,
        createdAt: row.created_at,
      })),
    };
  });

  app.post<{ Params: { sku: string }; Body: { rating?: number; body?: string } }>(
    "/api/products/:sku/reviews",
    async (request, reply) => {
      const user = await requireUser(request, reply);
      if (!user) return;
      if (user.role !== "customer") {
        return reply.code(403).send({ error: "Reviews are for customers who bought the item." });
      }
      const rating = Number(request.body?.rating);
      const body = text(request.body?.body);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !body || body.length > 500) {
        return reply.code(400).send({ error: "Send a rating from 1 to 5 and a short review." });
      }
      const bought = await pool.query(
        `select 1
         from order_lines ol
         join orders o on o.id = ol.order_id
         where o.user_id = $1 and ol.sku = $2 and o.status <> 'cancelled'
         limit 1`,
        [user.id, request.params.sku],
      );
      if (!bought.rows[0]) {
        return reply.code(403).send({ error: "You can review a product after you buy it." });
      }
      const product = await pool.query(`select sku from products where sku = $1`, [
        request.params.sku,
      ]);
      if (!product.rows[0]) return reply.code(404).send({ error: "Product not found." });
      try {
        const id = newId();
        await pool.query(
          `insert into product_reviews (id, sku, user_id, rating, body)
           values ($1, $2, $3, $4, $5)`,
          [id, request.params.sku, user.id, rating, body],
        );
        return reply.code(201).send({ review: { id, rating, body, hidden: false } });
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "23505") {
          return reply.code(409).send({ error: "You already reviewed this product." });
        }
        throw error;
      }
    },
  );

  app.post<{ Params: { id: string } }>("/api/reviews/:id/hide", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    if (!staff(user)) return reply.code(403).send({ error: "Staff only." });
    const result = await pool.query(
      `update product_reviews set hidden = true where id = $1 returning id, sku`,
      [request.params.id],
    );
    if (!result.rows[0]) return reply.code(404).send({ error: "Review not found." });
    return { id: request.params.id, hidden: true };
  });

  app.get<{ Params: { number: string } }>("/api/orders/:number/return", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const result = await pool.query(
      `select r.id, r.status, r.reason, r.refund_id, r.created_at, o.number
       from order_returns r
       join orders o on o.id = r.order_id
       where o.number = $1 and ($2::uuid is null or o.user_id = $2)`,
      [request.params.number, staff(user) ? null : user.id],
    );
    const row = result.rows[0];
    if (!row) return { return: null };
    return {
      return: {
        id: row.id,
        number: row.number,
        status: row.status,
        reason: row.reason,
        refundId: row.refund_id,
        createdAt: row.created_at,
      },
    };
  });

  app.post<{ Params: { number: string }; Body: { reason?: string } }>(
    "/api/orders/:number/return",
    async (request, reply) => {
      const user = await requireUser(request, reply);
      if (!user) return;
      if (user.role !== "customer") {
        return reply.code(403).send({ error: "Customers request returns." });
      }
      const reason = text(request.body?.reason);
      if (!reason || reason.length > 500) {
        return reply.code(400).send({ error: "A short reason is required." });
      }
      const order = await pool.query<{ id: string; status: string }>(
        `select id, status from orders where number = $1 and user_id = $2`,
        [request.params.number, user.id],
      );
      const row = order.rows[0];
      if (!row) return reply.code(404).send({ error: "Order not found." });
      if (row.status !== "delivered") {
        return reply.code(409).send({ error: "Only delivered orders can be returned." });
      }
      try {
        const id = newId();
        await pool.query(
          `insert into order_returns (id, order_id, user_id, status, reason)
           values ($1, $2, $3, 'requested', $4)`,
          [id, row.id, user.id, reason],
        );
        return reply.code(201).send({
          return: { id, number: request.params.number, status: "requested", reason },
        });
      } catch (error) {
        if ((error as { code?: string }).code === "23505") {
          return reply.code(409).send({ error: "This order already has a return." });
        }
        throw error;
      }
    },
  );

  app.post<{ Params: { number: string } }>(
    "/api/orders/:number/return/approve",
    async (request, reply) => {
      const user = await requireUser(request, reply);
      if (!user) return;
      if (!staff(user)) return reply.code(403).send({ error: "Staff only." });

      const found = await pool.query<{
        id: string;
        status: string;
        payment_intent_id: string | null;
        total_cents: number;
      }>(
        `select r.id, r.status, o.payment_intent_id, o.total_cents
         from order_returns r
         join orders o on o.id = r.order_id
         where o.number = $1`,
        [request.params.number],
      );
      const row = found.rows[0];
      if (!row) return reply.code(404).send({ error: "Return not found." });
      if (row.status !== "requested") {
        return reply.code(409).send({ error: "Only a requested return can be approved." });
      }
      if (!row.payment_intent_id) {
        return reply.code(409).send({ error: "This order has no payment to refund." });
      }

      let refundId = "";
      try {
        const refund = await refundPaymentIntent(row.payment_intent_id);
        refundId = refund.id;
      } catch (error) {
        const status =
          typeof (error as { status?: number }).status === "number"
            ? (error as { status: number }).status
            : 502;
        const message = error instanceof Error ? error.message : "Refund failed.";
        return reply.code(status).send({ error: message });
      }

      await pool.query(
        `update order_returns
         set status = 'refunded', refund_id = $2, updated_at = now()
         where id = $1 and status = 'requested'`,
        [row.id, refundId],
      );
      return { number: request.params.number, status: "refunded", refundId };
    },
  );

  app.post<{ Params: { number: string } }>(
    "/api/orders/:number/return/deny",
    async (request, reply) => {
      const user = await requireUser(request, reply);
      if (!user) return;
      if (!staff(user)) return reply.code(403).send({ error: "Staff only." });
      const result = await pool.query(
        `update order_returns r
         set status = 'denied', updated_at = now()
         from orders o
         where r.order_id = o.id and o.number = $1 and r.status = 'requested'
         returning r.id`,
        [request.params.number],
      );
      if (!result.rows[0]) {
        return reply.code(409).send({ error: "Only a requested return can be denied." });
      }
      return { number: request.params.number, status: "denied" };
    },
  );

  app.post<{ Body: { sku?: string } }>("/api/stock-alerts", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    if (user.role !== "customer") {
      return reply.code(403).send({ error: "Customers subscribe to stock alerts." });
    }
    const sku = text(request.body?.sku);
    if (!sku) return reply.code(400).send({ error: "A product sku is required." });
    const stock = await pool.query<{ available: number; name: string }>(
      `select p.name, i.on_hand - i.reserved as available
       from products p
       join inventory i on i.sku = p.sku
       where p.sku = $1`,
      [sku],
    );
    const product = stock.rows[0];
    if (!product) return reply.code(404).send({ error: "Product not found." });
    if (product.available > 0) {
      return reply.code(409).send({ error: "This product is already in stock." });
    }
    await pool.query(
      `insert into stock_alerts (user_id, sku)
       values ($1, $2)
       on conflict (user_id, sku) do update set notified_at = null, created_at = now()`,
      [user.id, sku],
    );
    return reply.code(201).send({ sku, waiting: true });
  });

  app.get("/api/notifications", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const result = await pool.query(
      `select id, kind, title, body, sku, read_at, created_at
       from notifications
       where user_id = $1
       order by created_at desc
       limit 50`,
      [user.id],
    );
    return {
      notifications: result.rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        title: row.title,
        body: row.body,
        sku: row.sku,
        readAt: row.read_at,
        createdAt: row.created_at,
      })),
    };
  });
}
