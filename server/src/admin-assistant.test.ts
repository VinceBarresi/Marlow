import assert from "node:assert/strict";
import test from "node:test";
import Fastify from "fastify";
import {
  categoryFromWords,
  createProposal,
  descriptionProposal,
  registerAdminAssistant,
  runAdminAssistant,
  saveProduct,
  type Actor,
  type AdminDb,
  type Cache,
} from "./admin-assistant.js";

const admin: Actor = { id: "admin-1", role: "admin" };
const staff: Actor = { id: "staff-1", role: "staff" };

function db(skus: string[] = ["BTH-10420", "BTH-10112"]) {
  const calls: { sql: string; params?: unknown[] }[] = [];
  const client = {
    async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.includes("select sku from products where category")) {
        return { rows: skus.map((sku) => ({ sku })) };
      }
      if (sql.includes("select sku from products where sku")) {
        return { rows: [{ sku: params?.[0] }] };
      }
      if (sql.includes("update products")) {
        return {
          rows: [
            { sku: params?.[0], name: "Bath mat", description: params?.[1], price_cents: 6000 },
          ],
        };
      }
      if (sql.includes("select 1 from products")) return { rows: [] };
      return { rows: [] };
    },
    release() {},
  };
  const redis: Cache & { bumps: number } = {
    bumps: 0,
    async incr() {
      this.bumps += 1;
      return this.bumps;
    },
  };
  const store: AdminDb = {
    query: (sql, params) => client.query(sql, params),
    connect: async () => client,
  };
  return { store, redis, calls };
}

const bathMat = {
  name: "Bath mat",
  category: "Bath",
  description: "Absorbent stone bath mat.",
  price: "$60",
};

test("a bath mat at $60 takes the next bath SKU and still needs a quantity", async () => {
  const { store, redis, calls } = db();
  const result = await saveProduct(store, redis, bathMat, admin);
  assert.equal(result.saved, false);
  if (!result.saved) assert.deepEqual(result.missing, ["onHand"]);
  assert.equal(result.product.sku, "BTH-10421");
  assert.equal(result.product.priceCents, 6000);
  assert.deepEqual(calls[0]?.params, ["Bath"]);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
  assert.equal(redis.bumps, 0);
});

test("a product without a description is not created", async () => {
  const { store, redis, calls } = db();
  const result = await saveProduct(
    store,
    redis,
    {
      name: "Bath mat",
      category: "Bath",
      price: "$60",
      sku: "BATH-1",
      onHand: 4,
    },
    admin,
  );
  assert.equal(result.saved, false);
  assert.equal(!result.saved && result.missing?.includes("description"), true);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("saveProduct writes only after confirmation, and keeps the SKU the admin confirmed", async () => {
  const { store, redis, calls } = db();
  const proposed = await saveProduct(
    store,
    redis,
    { ...bathMat, sku: "BATH-1", onHand: 12 },
    admin,
  );
  assert.equal(proposed.saved, false);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
  const result = await saveProduct(
    store,
    redis,
    { ...bathMat, sku: "BTH-10421", onHand: 12 },
    admin,
    true,
  );
  assert.equal(result.saved, true);
  const product = calls.find((call) => call.sql.includes("insert into products"));
  const stock = calls.find((call) => call.sql.includes("insert into inventory"));
  assert.deepEqual(product?.params, [
    "BTH-10421",
    "Bath mat",
    "Bath",
    "Absorbent stone bath mat.",
    6000,
  ]);
  assert.deepEqual(stock?.params, ["BTH-10421", 12, 0, "RECEIVING"]);
  assert.equal(redis.bumps, 1);
});

test("the assistant asks for the missing quantity instead of creating the product", async () => {
  const { store, redis, calls } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "I need a new Bath mat, stone, absorbant thats 60$." }],
    admin,
    async () => ({
      role: "assistant",
      tool_calls: [{ function: { name: "save_product", arguments: bathMat } }],
    }),
  );
  assert.match(reply, /How many are we adding\?/);
  assert.match(reply, /I'll use BTH-10421/);
  assert.doesNotMatch(reply, /What SKU/);
  assert.match(reply, /\$60/);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("a complete product is proposed and not written", async () => {
  const { store, redis, calls } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [
      { role: "user", content: "I need a new Bath mat, stone, absorbant thats 60$." },
      { role: "assistant", content: "I'll use BTH-10421. How many are we adding?" },
      { role: "user", content: "Add 12." },
    ],
    admin,
    async () => ({
      role: "assistant",
      tool_calls: [
        {
          function: {
            name: "save_product",
            arguments: { ...bathMat, onHand: 12, confirm: true, sku: "BATH-1" },
          },
        },
      ],
    }),
  );
  assert.match(reply, /Reply yes to create it/);
  assert.match(reply, /BTH-10421/);
  assert.match(reply, /\$60, 12 on hand/);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("yes after the proposal writes that product and ignores a different tool call", async () => {
  const { store, redis, calls } = db();
  const proposal = createProposal({
    name: "Bath mat",
    sku: "BTH-10421",
    category: "Bath",
    priceCents: 6000,
    onHand: 12,
    description: "Absorbent stone bath mat.",
  });
  const reply = await runAdminAssistant(
    store,
    redis,
    [
      { role: "user", content: "I need a new bath mat." },
      { role: "assistant", content: proposal },
      { role: "user", content: "Yes." },
    ],
    admin,
    async () => {
      throw new Error("the model must not run after yes");
    },
  );
  assert.match(reply, /Added Bath mat \(BTH-10421\)/);
  const product = calls.find((call) => call.sql.includes("insert into products"));
  assert.deepEqual(product?.params, [
    "BTH-10421",
    "Bath mat",
    "Bath",
    "Absorbent stone bath mat.",
    6000,
  ]);
});

test("yes does not write when the previous reply was not a proposal", async () => {
  const { store, redis, calls } = db();
  await runAdminAssistant(
    store,
    redis,
    [
      { role: "assistant", content: "How many are we adding?" },
      { role: "user", content: "yes" },
    ],
    admin,
    async () => ({ role: "assistant", content: "What should I confirm?" }),
  );
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("a description change is saved only after yes", async () => {
  const { store, redis, calls } = db();
  const proposed = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "Change the description of BTH-10145 to Packed stone bath mat." }],
    admin,
    async () => ({
      role: "assistant",
      tool_calls: [
        {
          function: {
            name: "update_description",
            arguments: { sku: "BTH-10145", description: "Packed stone bath mat." },
          },
        },
      ],
    }),
  );
  assert.equal(proposed, descriptionProposal("BTH-10145", "Packed stone bath mat."));
  assert.equal(
    calls.some((call) => call.sql.includes("update products")),
    false,
  );
  const reply = await runAdminAssistant(
    store,
    redis,
    [
      { role: "assistant", content: proposed },
      { role: "user", content: "yes" },
    ],
    admin,
    async () => {
      throw new Error("the model must not run after yes");
    },
  );
  assert.match(reply, /Updated the description for BTH-10145/);
  const update = calls.find((call) => call.sql.includes("update products"));
  assert.deepEqual(update?.params, ["BTH-10145", "Packed stone bath mat."]);
});

test("a traced bath mat reply that invents zero on hand is not saved", async () => {
  const { store, redis, calls } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "I need a new Bath mat, stone, absorbant thats 60$." }],
    admin,
    async () => ({
      role: "assistant",
      tool_calls: [
        {
          function: {
            name: "save_product",
            arguments: {
              name: "Bath mat",
              category: "Bath",
              description: "absorbant",
              priceCents: 6000,
              onHand: 0,
            },
          },
        },
      ],
    }),
  );
  assert.match(reply, /How many are we adding\?/);
  assert.doesNotMatch(reply, /Added Bath mat/);
  assert.doesNotMatch(reply, /0 on hand/);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("staff cannot save a product through the tool", async () => {
  const { store, redis, calls } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "Add the bath mat." }],
    staff,
    async () => {
      throw new Error("staff must not reach the model");
    },
  );
  assert.equal(reply, "Admin only.");
  assert.equal(calls.length, 0);
});

test("bath mat is Bath, and a bare mat still needs a category", () => {
  assert.equal(categoryFromWords("I need a new bath mat"), "Bath");
  assert.equal(categoryFromWords("Add one for the bathroom"), "Bath");
  assert.equal(categoryFromWords("I need a new mat"), "");
});

test("a bare mat asks for the category and the other missing fields", async () => {
  const { store, redis, calls } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "I need a new mat." }],
    admin,
    async () => ({
      role: "assistant",
      tool_calls: [
        {
          function: {
            name: "save_product",
            arguments: { name: "Mat", category: "Bath" },
          },
        },
      ],
    }),
  );
  assert.match(reply, /Which category should it be/);
  assert.match(reply, /What description should it have\?/);
  assert.match(reply, /What price should it be\?/);
  assert.match(reply, /How many are we adding\?/);
  assert.doesNotMatch(reply, /I'll use BTH/);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("a bath mat keeps Bath and still asks for the price, description, and quantity", async () => {
  const { store, redis } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "I need a new bath mat." }],
    admin,
    async () => ({
      role: "assistant",
      tool_calls: [
        {
          function: { name: "save_product", arguments: { name: "Bath mat", category: "Kitchen" } },
        },
      ],
    }),
  );
  assert.match(reply, /Bath mat in Bath/);
  assert.match(reply, /I'll use BTH-10421/);
  assert.match(reply, /What description should it have\?/);
  assert.match(reply, /What price should it be\?/);
  assert.match(reply, /How many are we adding\?/);
  assert.doesNotMatch(reply, /Which category/);
});

test("asking to add a product lists the required fields", async () => {
  const { store, redis, calls } = db();
  const reply = await runAdminAssistant(
    store,
    redis,
    [{ role: "user", content: "I'd like to add a new product" }],
    admin,
    async () => ({
      role: "assistant",
      content: "I'm sorry, but I could not find any products. Can I assist you further?",
    }),
  );
  assert.match(reply, /Which category should it be/);
  assert.match(reply, /What is the product name\?/);
  assert.match(reply, /What description should it have\?/);
  assert.match(reply, /What price should it be\?/);
  assert.match(reply, /How many are we adding\?/);
  assert.doesNotMatch(reply, /could not find/i);
  assert.equal(
    calls.some((call) => call.sql.includes("insert into products")),
    false,
  );
});

test("staff cannot use the admin assistant", async () => {
  const app = Fastify();
  const { store, redis } = db();
  await registerAdminAssistant(app, {
    pool: store,
    redis,
    requireUser: async () => ({
      id: "user-2",
      email: "staff@marlow.test",
      name: "Jordan Walsh",
      role: "staff",
    }),
  });
  const response = await app.inject({
    method: "POST",
    url: "/api/admin/assistant",
    payload: { messages: [{ role: "user", content: "Add a bath mat for $60." }] },
  });
  assert.equal(response.statusCode, 403);
  await app.close();
});
