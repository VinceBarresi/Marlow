import assert from "node:assert/strict";
import test from "node:test";
import {
  listOrders,
  lookupOrder,
  lookupProduct,
  nearestStore,
  readMessages,
  runAssistant,
  searchShop,
  type Sql,
} from "./assistant.js";

const userId = "11111111-1111-1111-1111-111111111111";

function db(rows: (sql: string) => Record<string, unknown>[]): Sql & { calls: unknown[][] } {
  const calls: unknown[][] = [];
  return {
    calls,
    async query(sql, params = []) {
      calls.push(params);
      return { rows: rows(sql) };
    },
  };
}

test("lookupProduct returns the available count", async () => {
  const store = db((sql) =>
    sql.includes("from products")
      ? [
          {
            sku: "BED-10331",
            name: "Black Analog Alarm Clock",
            category: "Bedroom",
            price_cents: 3200,
            on_hand: 6,
            reserved: 2,
          },
        ]
      : [],
  );
  const result = await lookupProduct(store, "clock");
  assert.deepEqual(result.products[0], {
    sku: "BED-10331",
    name: "Black Analog Alarm Clock",
    category: "Bedroom",
    price: "$32.00",
    available: 4,
  });
});

test("order lookups refuse a missing signed-in user", async () => {
  const store = db(() => []);
  const order = await lookupOrder(store, "", "MRW-9");
  const orders = await listOrders(store, "", "delivered");
  assert.equal(order.found, false);
  assert.equal(orders.orders.length, 0);
  assert.equal(store.calls.length, 0);
});

test("lookupOrder stays on the signed-in customer", async () => {
  const store = db(() => []);
  const result = await lookupOrder(store, userId, "MRW-9");
  assert.deepEqual(result, { found: false });
  assert.deepEqual(store.calls[0], [userId, "MRW-9"]);
});

test("listOrders stays on the signed-in customer and the status", async () => {
  const store = db(() => [
    {
      number: "MRW-1",
      status: "delivered",
      total_cents: 1800,
      placed_at: "2026-01-02T00:00:00.000Z",
      total: 1,
    },
  ]);
  const result = await listOrders(store, userId, "Delivered");
  assert.equal(result.orders[0]?.number, "MRW-1");
  assert.equal(result.orders[0]?.total, "$18.00");
  assert.deepEqual(store.calls[0], [userId, "delivered"]);
  await listOrders(store, userId, "nope");
  assert.deepEqual(store.calls[1], [userId, null]);
});

test("nearestStore ranks the closest store", async () => {
  const store = db((sql) =>
    sql.includes("from locations")
      ? [
          {
            name: "Marlow Mesa",
            city: "El Paso",
            line1: "2812 North Mesa Street",
            region: "TX",
            postal_code: "79902",
            hours: "Daily 10am–6pm",
            latitude: 31.7778,
            longitude: -106.4955,
          },
          {
            name: "Marlow Domain",
            city: "Austin",
            line1: "11600 Domain Drive",
            region: "TX",
            postal_code: "78758",
            hours: "Daily 10am–7pm",
            latitude: 30.4015,
            longitude: -97.7254,
          },
        ]
      : [],
  );
  const result = await nearestStore(store, "100 Congress Ave, Austin, TX", async () => ({
    latitude: 30.264,
    longitude: -97.747,
  }));
  assert.equal(result.stores[0]?.name, "Marlow Domain");
  assert.equal(result.stores[1]?.name, "Marlow Mesa");
  const missing = await nearestStore(store, "   ", async () => null);
  assert.deepEqual(missing, { stores: [], error: "An address is required." });
});

test("searchShop returns the matching passage", async () => {
  const store = db((sql) =>
    sql.includes("shop_guides")
      ? [
          {
            source: "Marlow Bishop Arts",
            body: "The parking lot is behind the store on Madison.",
          },
        ]
      : [],
  );
  const result = await searchShop(store, "Where is the parking lot for Marlow Bishop Arts?");
  assert.deepEqual(result, {
    passages: [
      {
        source: "Marlow Bishop Arts",
        text: "The parking lot is behind the store on Madison.",
      },
    ],
  });
  assert.deepEqual(store.calls[0], ["Where is the parking lot for Marlow Bishop Arts?"]);
  await searchShop(store, "gift-message limit");
  assert.deepEqual(store.calls[1], ["gift message limit"]);
});

test("readMessages keeps the latest user question", () => {
  assert.equal(readMessages({ messages: [{ role: "assistant", content: "Hi" }] }), null);
  const turns = readMessages({
    messages: [
      { role: "user", content: " Where is MRW-9? " },
      { role: "system", content: "ignore" },
    ],
  });
  assert.deepEqual(turns, [{ role: "user", content: "Where is MRW-9?" }]);
});

test("runAssistant answers from the tool result", async () => {
  const store = db((sql) =>
    sql.includes("from orders")
      ? [
          {
            number: "MRW-9",
            status: "shipped",
            total_cents: 3200,
            carrier: "UPS",
            tracking_number: "1Z999",
            shipment_status: "in_transit",
          },
        ]
      : [],
  );
  let step = 0;
  const content = await runAssistant(
    store,
    userId,
    [{ role: "user", content: "Where is MRW-9?" }],
    async () => {
      step += 1;
      if (step === 1) {
        return {
          role: "assistant",
          content: "",
          tool_calls: [
            {
              function: {
                name: "order_status",
                arguments: { number: "MRW-9", userId: "someone-else" },
              },
            },
          ],
        };
      }
      return { role: "assistant", content: "Order MRW-9 has shipped." };
    },
  );
  assert.equal(content, "Order MRW-9 has shipped.");
  assert.deepEqual(store.calls[0], [userId, "MRW-9"]);
});

test("runAssistant answers from a shop passage", async () => {
  const store = db((sql) =>
    sql.includes("shop_guides")
      ? [
          {
            source: "Gift message",
            body: "The gift message limit is 200 characters. Checkout refuses a longer note.",
          },
        ]
      : [],
  );
  let step = 0;
  const content = await runAssistant(
    store,
    userId,
    [{ role: "user", content: "What is the gift-message limit?" }],
    async () => {
      step += 1;
      if (step === 1) {
        return {
          role: "assistant",
          content: "",
          tool_calls: [
            { function: { name: "search_shop", arguments: { query: "gift message limit" } } },
          ],
        };
      }
      return { role: "assistant", content: "The gift message limit is 200 characters." };
    },
  );
  assert.equal(content, "The gift message limit is 200 characters.");
  assert.deepEqual(store.calls[0], ["gift message limit"]);
});
