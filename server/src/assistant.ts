import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { traced } from "./trace.js";

type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "staff" | "admin";
};

type Deps = {
  pool: Sql;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<SessionUser | null>;
};

type Row = Record<string, unknown>;

export type Sql = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Row[] }>;
};

type Turn = { role: "user" | "assistant"; content: string };

type ToolCall = {
  function?: { name?: string; arguments?: unknown };
};

type ModelMessage = {
  role: string;
  content?: string;
  tool_calls?: ToolCall[];
  tool_name?: string;
};

const system = [
  "You are the Marlow shop assistant.",
  "Use lookup_product for catalog price and stock.",
  "Use order_status for one order number.",
  "Use list_orders when the customer asks for their orders, including every delivered order. Pass status delivered for that.",
  "Use nearest_store when they give an address and want the closest store.",
  "Use search_shop for store notes and shop policies, including parking, gift messages, returns, shipping, and pickup.",
  "If a tool says an order was not found, say you cannot see that order.",
  "Do not invent stock counts, shipping status, tracking numbers, order lists, distances, or policy limits.",
  "Answer from the tool results.",
].join(" ");

const tools = [
  {
    type: "function",
    function: {
      name: "lookup_product",
      description: "Find products by name or SKU, including how many are available.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "order_status",
      description:
        "Look up one order by its number. The order must belong to the signed-in customer.",
      parameters: {
        type: "object",
        properties: { number: { type: "string" } },
        required: ["number"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_orders",
      description:
        "List orders for the signed-in customer. Use status delivered when they ask for delivered orders.",
      parameters: {
        type: "object",
        properties: {
          status: {
            type: "string",
            description:
              "paid, picking, shipped, out_for_delivery, delivered, or cancelled. Omit for every status.",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "nearest_store",
      description: "Find the Marlow store closest to a street address.",
      parameters: {
        type: "object",
        properties: { address: { type: "string" } },
        required: ["address"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_shop",
      description:
        "Search store notes and shop policies. Use this for parking, pickup counters, gift messages, returns, shipping, and store hours written in a note.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
  },
];

function needle(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 80).replace(/[%_]/g, "") : "";
}

function orderNumber(value: unknown) {
  const number = typeof value === "string" ? value.trim().slice(0, 40) : "";
  return /^[A-Za-z0-9-]+$/.test(number) ? number : "";
}

const orderStatuses = new Set([
  "paid",
  "picking",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);

function orderStatus(value: unknown) {
  const status = typeof value === "string" ? value.trim().toLowerCase().replace(/\s+/g, "_") : "";
  return orderStatuses.has(status) ? status : "";
}

function milesBetween(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const radius = 3958.8;
  const lat = ((to.latitude - from.latitude) * Math.PI) / 180;
  const lon = ((to.longitude - from.longitude) * Math.PI) / 180;
  const a =
    Math.sin(lat / 2) ** 2 +
    Math.cos((from.latitude * Math.PI) / 180) *
      Math.cos((to.latitude * Math.PI) / 180) *
      Math.sin(lon / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export type Point = { latitude: number; longitude: number };

async function nominatim(address: string): Promise<Point | null> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`,
    { headers: { "user-agent": "Marlow shop assistant" }, signal: AbortSignal.timeout(8000) },
  );
  if (!response.ok) return null;
  const rows = (await response.json()) as Array<{ lat?: string; lon?: string }>;
  const latitude = Number(rows[0]?.lat);
  const longitude = Number(rows[0]?.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export async function lookupProduct(db: Sql, query: string) {
  const name = needle(query);
  if (!name) return { products: [] };
  const result = await db.query(
    `select p.sku, p.name, p.category, p.price_cents, i.on_hand, i.reserved
     from products p
     join inventory i on i.sku = p.sku
     where p.name ilike '%' || $1 || '%' or p.sku = $1
     order by p.name
     limit 5`,
    [name],
  );
  return {
    products: result.rows.map((row) => {
      const onHand = Number(row.on_hand);
      const reserved = Number(row.reserved);
      return {
        sku: String(row.sku),
        name: String(row.name),
        category: String(row.category),
        price: money(Number(row.price_cents)),
        available: onHand - reserved,
      };
    }),
  };
}

export async function searchShop(db: Sql, query: string) {
  const text = query.trim().replace(/-/g, " ").slice(0, 200);
  if (!text) return { passages: [] };
  try {
    const result = await db.query(
      `select docs.source, docs.body
       from (
         select l.name as source,
                l.note as body,
                to_tsvector('english', l.name || ' ' || l.city || ' ' || l.note) as document
         from locations l
         where l.note <> ''
         union all
         select g.title, g.body, to_tsvector('english', g.title || ' ' || g.body)
         from shop_guides g
       ) docs
       where docs.document @@ plainto_tsquery('english', $1)
       order by ts_rank(docs.document, plainto_tsquery('english', $1)) desc
       limit 4`,
      [text],
    );
    return {
      passages: result.rows.map((row) => ({
        source: String(row.source),
        text: String(row.body),
      })),
    };
  } catch {
    return { passages: [], error: "Search is unavailable." };
  }
}

export async function listOrders(db: Sql, userId: string, status: string) {
  if (!userId) return { status: "any", total: 0, orders: [], error: "Sign in required." };
  const filter = orderStatus(status);
  const result = await db.query(
    `select o.number, o.status, o.total_cents, o.placed_at, count(*) over()::int as total
     from orders o
     where o.user_id = $1 and ($2::text is null or o.status = $2)
     order by o.placed_at desc
     limit 20`,
    [userId, filter || null],
  );
  return {
    status: filter || "any",
    total: Number(result.rows[0]?.total ?? 0),
    orders: result.rows.map((row) => ({
      number: String(row.number),
      status: String(row.status),
      total: money(Number(row.total_cents)),
      placedAt: row.placed_at instanceof Date ? row.placed_at.toISOString() : String(row.placed_at),
    })),
  };
}

export async function nearestStore(
  db: Sql,
  address: string,
  geocode: (query: string) => Promise<Point | null> = nominatim,
) {
  const text = address.trim().slice(0, 200);
  if (!text) return { stores: [], error: "An address is required." };
  let point: Point | null;
  try {
    point = await geocode(text);
  } catch {
    point = null;
  }
  if (!point) return { stores: [], error: "That address could not be located." };
  const result = await db.query(
    `select name, city, line1, region, postal_code, hours, latitude, longitude
     from locations
     order by name`,
  );
  const stores = result.rows
    .map((row) => {
      const latitude = Number(row.latitude);
      const longitude = Number(row.longitude);
      return {
        name: String(row.name),
        address: `${row.line1}, ${row.city}, ${row.region} ${row.postal_code}`,
        hours: String(row.hours),
        miles: Number(milesBetween(point, { latitude, longitude }).toFixed(1)),
      };
    })
    .sort((left, right) => left.miles - right.miles)
    .slice(0, 3);
  return { address: text, stores };
}

export async function lookupOrder(db: Sql, userId: string, number: string) {
  if (!userId) return { found: false, error: "Sign in required." };
  const order = orderNumber(number);
  if (!order) return { found: false };
  const result = await db.query(
    `select o.number, o.status, o.total_cents, s.carrier, s.tracking_number, s.status as shipment_status
     from orders o
     left join shipments s on s.order_id = o.id
     where o.user_id = $1 and o.number = $2`,
    [userId, order],
  );
  const row = result.rows[0];
  if (!row) return { found: false };
  return {
    found: true,
    number: String(row.number),
    status: String(row.status),
    total: money(Number(row.total_cents)),
    carrier: row.carrier ? String(row.carrier) : null,
    trackingNumber: row.tracking_number ? String(row.tracking_number) : null,
    shipmentStatus: row.shipment_status ? String(row.shipment_status) : null,
  };
}

export function readMessages(body: unknown): Turn[] | null {
  if (
    !body ||
    typeof body !== "object" ||
    !Array.isArray((body as { messages?: unknown }).messages)
  ) {
    return null;
  }
  const turns: Turn[] = [];
  for (const item of (body as { messages: unknown[] }).messages.slice(-12)) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const text = content.trim().slice(0, 2000);
    if (!text) continue;
    turns.push({ role, content: text });
  }
  const last = turns.at(-1);
  if (!last || last.role !== "user") return null;
  return turns;
}

function argsOf(call: ToolCall) {
  const value = call.function?.arguments;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (value && typeof value === "object") return value as Record<string, unknown>;
  return {};
}

async function runTool(db: Sql, userId: string, call: ToolCall) {
  const name = call.function?.name;
  const args = argsOf(call);
  if (name === "lookup_product") return lookupProduct(db, String(args.query ?? ""));
  if (name === "order_status") return lookupOrder(db, userId, String(args.number ?? ""));
  if (name === "list_orders") return listOrders(db, userId, String(args.status ?? ""));
  if (name === "save_product" || name === "update_description") {
    return { error: "Admin only." };
  }
  if (name === "nearest_store") return nearestStore(db, String(args.address ?? ""));
  if (name === "search_shop") return searchShop(db, String(args.query ?? ""));
  return { error: "Unknown tool." };
}

export async function runAssistant(
  db: Sql,
  userId: string,
  turns: Turn[],
  chat: (messages: ModelMessage[]) => Promise<ModelMessage> = ollamaChat,
) {
  const metadata = { user_id: userId };
  const ask = traced("ollama", "llm", metadata, chat);
  const execute = traced("shop_assistant", "chain", metadata, async () => {
    const messages: ModelMessage[] = [{ role: "system", content: system }, ...turns];
    for (let round = 0; round < 4; round += 1) {
      const message = await ask(messages);
      const calls = message.tool_calls ?? [];
      if (calls.length === 0) {
        const content = message.content?.trim();
        return content || "I don't have a reply for that.";
      }
      messages.push(message);
      for (const call of calls) {
        const result = await traced(call.function?.name ?? "shop_tool", "tool", metadata, () =>
          runTool(db, userId, call),
        )();
        messages.push({
          role: "tool",
          tool_name: call.function?.name,
          content: JSON.stringify(result),
        });
      }
    }
    return "I couldn't finish that lookup.";
  });
  return execute();
}

async function ollamaChat(messages: ModelMessage[]): Promise<ModelMessage> {
  const base = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
  const response = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL ?? "llama3.2",
      messages,
      tools,
      stream: false,
    }),
  });
  if (!response.ok) throw new Error(`Ollama responded ${response.status}`);
  const body = (await response.json()) as { message?: ModelMessage };
  if (!body.message) throw new Error("Ollama returned no message");
  return body.message;
}

export async function registerAssistant(app: FastifyInstance, { pool, requireUser }: Deps) {
  app.post("/api/assistant", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const turns = readMessages(request.body);
    if (!turns) return reply.code(400).send({ error: "Ask a question." });
    try {
      const content = await runAssistant(pool, user.id, turns, ollamaChat);
      return { message: { role: "assistant", content } };
    } catch {
      return reply.code(503).send({
        error: "The shop assistant is unavailable. Start Ollama and pull llama3.2.",
      });
    }
  });
}
