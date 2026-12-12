import assert from "node:assert/strict";
import test from "node:test";
import { lookupOrder, lookupProduct, readMessages, runAssistant, type Sql } from "./assistant.js";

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

test("lookupOrder stays on the signed-in customer", async () => {
  const store = db(() => []);
  const result = await lookupOrder(store, userId, "MRW-9");
  assert.deepEqual(result, { found: false });
  assert.deepEqual(store.calls[0], [userId, "MRW-9"]);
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
          tool_calls: [{ function: { name: "order_status", arguments: { number: "MRW-9" } } }],
        };
      }
      return { role: "assistant", content: "Order MRW-9 has shipped." };
    },
  );
  assert.equal(content, "Order MRW-9 has shipped.");
  assert.deepEqual(store.calls[0], [userId, "MRW-9"]);
});
