import assert from "node:assert/strict";
import test from "node:test";
import Fastify from "fastify";
import { registerCatalog } from "./catalog.js";

type Role = "customer" | "staff" | "admin";

function shop(role: Role, options?: { taken?: boolean; missing?: boolean }) {
  const queries: { sql: string; params?: unknown[] }[] = [];
  let cacheBumps = 0;
  const client = {
    async query(sql: string, params?: unknown[]) {
      queries.push({ sql, params });
      if (sql.includes("select 1 from products")) return { rows: options?.taken ? [{}] : [] };
      if (sql.includes("update products")) {
        if (options?.missing) return { rows: [] };
        return {
          rows: [
            {
              sku: "BED-1",
              name: "Clock",
              category: "Bedroom",
              description: params?.[1],
              price_cents: 3200,
              on_hand: 6,
              reserved: 1,
              available: 5,
            },
          ],
        };
      }
      return { rows: [] };
    },
    release() {},
  };
  const app = Fastify();
  return {
    app,
    queries,
    cacheBumps: () => cacheBumps,
    ready: registerCatalog(app, {
      pool: { connect: async () => client, query: client.query.bind(client) } as never,
      redis: {
        incr: async () => {
          cacheBumps += 1;
          return cacheBumps;
        },
      } as never,
      requireUser: async () => ({
        id: "user-1",
        email: "admin@marlow.test",
        name: "Avery Chen",
        role,
      }),
    }),
  };
}

const product = {
  sku: "BED-1",
  name: "Black Analog Alarm Clock",
  category: "Bedroom",
  description: "A quiet alarm clock for the nightstand.",
  priceCents: 3200,
  onHand: 4,
};

test("an admin can add a product and its inventory row", async () => {
  const { app, queries, cacheBumps, ready } = shop("admin");
  await ready;
  const response = await app.inject({ method: "POST", url: "/api/products", payload: product });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json().product.available, 4);
  const inserted = queries.find((query) => query.sql.includes("insert into products"));
  const stock = queries.find((query) => query.sql.includes("insert into inventory"));
  assert.deepEqual(inserted?.params, [
    "BED-1",
    "Black Analog Alarm Clock",
    "Bedroom",
    "A quiet alarm clock for the nightstand.",
    3200,
  ]);
  assert.deepEqual(stock?.params, ["BED-1", 4, 0, "RECEIVING"]);
  assert.equal(cacheBumps(), 1);
  await app.close();
});

test("staff cannot add a product", async () => {
  const { app, queries, ready } = shop("staff");
  await ready;
  const response = await app.inject({ method: "POST", url: "/api/products", payload: product });
  assert.equal(response.statusCode, 403);
  assert.equal(queries.length, 0);
  await app.close();
});

test("a duplicate SKU is refused", async () => {
  const { app, queries, ready } = shop("admin", { taken: true });
  await ready;
  const response = await app.inject({ method: "POST", url: "/api/products", payload: product });
  assert.equal(response.statusCode, 409);
  assert.equal(
    queries.some((query) => query.sql.includes("insert into products")),
    false,
  );
  await app.close();
});

test("an admin can replace a product description", async () => {
  const { app, queries, cacheBumps, ready } = shop("admin");
  await ready;
  const response = await app.inject({
    method: "PATCH",
    url: "/api/products/BED-1/description",
    payload: { description: "Packed at the main warehouse." },
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().product.description, "Packed at the main warehouse.");
  assert.equal(response.json().product.available, 5);
  assert.deepEqual(queries[0]?.params, ["BED-1", "Packed at the main warehouse."]);
  assert.match(queries[0]?.sql ?? "", /set description/);
  assert.equal(cacheBumps(), 1);
  await app.close();
});

test("an unknown product description edit is a 404", async () => {
  const { app, ready } = shop("admin", { missing: true });
  await ready;
  const response = await app.inject({
    method: "PATCH",
    url: "/api/products/NOPE/description",
    payload: { description: "Missing." },
  });
  assert.equal(response.statusCode, 404);
  await app.close();
});
