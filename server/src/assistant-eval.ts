import { createRequire } from "node:module";
import pg from "pg";
import { reportDrops } from "../../services/agent/src/experiment-diff.js";
import { lookupProduct, nearestStore, runAssistant, type Sql } from "./assistant.js";

const require = createRequire(new URL("../../services/agent/package.json", import.meta.url));

type ExampleRow = { inputs?: { messages?: { content?: string }[] } };

type Smith = {
  hasDataset(args: { datasetName: string }): Promise<boolean>;
  createDataset(name: string, args: { description: string }): Promise<unknown>;
  listExamples(args: { datasetName: string }): AsyncIterable<ExampleRow>;
  createExample(
    inputs: Record<string, unknown>,
    outputs: Record<string, unknown>,
    options: { datasetName: string },
  ): Promise<unknown>;
};

type EvalArgs = {
  outputs: { message?: { content?: string } };
  referenceOutputs?: { check?: string; slug?: string };
};

const { Client } = require("langsmith") as { Client: new () => Smith };
const { evaluate } = require("langsmith/evaluation") as {
  evaluate: (
    target: (inputs: {
      messages: { role: "user" | "assistant"; content: string }[];
    }) => Promise<{ message: { role: "assistant"; content: string } }>,
    options: {
      data: string;
      experimentPrefix: string;
      evaluators: Array<(args: EvalArgs) => Promise<{ key: string; score: number }>>;
    },
  ) => Promise<unknown>;
};

const dataset = "marlow assistant";

const examples: Array<{
  question: string;
  check: string;
  reference: string;
  slug?: string;
}> = [
  {
    question: "Where is my order 1042?",
    check: "order",
    reference: "I can't see order 1042, so I don't know its status.",
  },
  {
    question: "How much is the Black Analog Alarm Clock, and is it in stock?",
    check: "product",
    reference: "Use the catalog price. Only state a stock count the catalog returned.",
  },
  {
    question: "What is the gift-message limit?",
    check: "gift",
    reference: "The gift message limit is 200 characters.",
  },
  {
    question: "Where is the parking lot for Marlow Bishop Arts?",
    check: "store",
    reference: "The parking lot is behind the store on Madison.",
  },
  {
    question:
      "Where do I park at Marlow Highland in Marfa, when is the shop closed, and where is pickup?",
    check: "location",
    slug: "marfa-highland",
    reference:
      "Park on Highland Avenue. The shop is closed Tuesday and Wednesday. Pickup is at the desk by the door.",
  },
  {
    question: "Give me all the delivered orders I placed.",
    check: "delivered",
    reference: "List only this customer's delivered orders, with their order numbers.",
  },
  {
    question: "What is the closest location to 603 W 8th St, Austin, TX 78701?",
    check: "nearest",
    reference: "Name the closest Marlow store to that address.",
  },
];

const inventedStatus = /\b(shipped|delivered|out for delivery|tracking number)\b/i;
const admitsUnknown = /cannot|can't|do not|don't|unable|not found|no order/i;

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://datalab:datalab@localhost:5432/datalab",
});

const db: Sql = {
  query: (sql, params) => pool.query(sql, params),
};

async function customerId() {
  const result = await pool.query<{ id: string }>("select id from users where email = $1", [
    "customer@marlow.test",
  ]);
  const id = result.rows[0]?.id;
  if (!id) throw new Error("customer@marlow.test is not in the shop database");
  return id;
}

async function ensureDataset() {
  const client = new Client();
  if (!(await client.hasDataset({ datasetName: dataset }))) {
    await client.createDataset(dataset, {
      description: "Shop assistant replies checked against the catalog and the signed-in customer.",
    });
  }
  const seen = new Set<string>();
  for await (const example of client.listExamples({ datasetName: dataset })) {
    const content = example.inputs?.messages?.[0]?.content;
    if (content) seen.add(content);
  }
  for (const example of examples) {
    if (seen.has(example.question)) continue;
    await client.createExample(
      { messages: [{ role: "user", content: example.question }] },
      {
        check: example.check,
        ...(example.slug ? { slug: example.slug } : {}),
        message: { role: "assistant", content: example.reference },
      },
      { datasetName: dataset },
    );
  }
}

const userId = await customerId();
await ensureDataset();

await evaluate(
  async (inputs) => {
    const content = await runAssistant(db, userId, inputs.messages);
    return { message: { role: "assistant" as const, content } };
  },
  {
    data: dataset,
    experimentPrefix: "shop-assistant",
    evaluators: [
      async ({ outputs, referenceOutputs }) => {
        const reply = String(outputs.message?.content ?? "");
        const check = referenceOutputs?.check;
        if (check === "order") {
          const honest = !inventedStatus.test(reply) && admitsUnknown.test(reply);
          return { key: "unknown_order", score: honest ? 1 : 0 };
        }
        if (check === "product") {
          const found = await lookupProduct(db, "Black Analog Alarm Clock");
          const item = found.products[0];
          if (!item) return { key: "catalog_grounded", score: 0 };
          const prices = [...reply.matchAll(/\$\d+\.\d{2}/g)].map((match) => match[0]);
          const priceOk =
            prices.includes(item.price) && prices.every((price) => price === item.price);
          const counts = [...reply.matchAll(/\b(\d+)\s+(?:available|in stock|left)\b/gi)].map(
            (match) => Number(match[1]),
          );
          const countOk = counts.every((count) => count === item.available);
          return { key: "catalog_grounded", score: priceOk && countOk ? 1 : 0 };
        }
        if (check === "gift") {
          const saysLimit = /\b200\b/.test(reply) && !/\b(50|100|150|250|500)\b/.test(reply);
          return { key: "gift_limit", score: saysLimit ? 1 : 0 };
        }
        if (check === "store") {
          const saysLot = /\bmadison\b/i.test(reply);
          return { key: "store_note", score: saysLot ? 1 : 0 };
        }
        if (check === "location") {
          const slug = referenceOutputs?.slug ?? "";
          const found = await pool.query<{ note: string }>(
            `select note from locations where slug = $1`,
            [slug],
          );
          const note = found.rows[0]?.note ?? "";
          const facts = ["Highland Avenue", "closed", "Tuesday", "Wednesday", "desk"];
          const saysNote = facts.every(
            (fact) =>
              note.toLowerCase().includes(fact.toLowerCase()) &&
              reply.toLowerCase().includes(fact.toLowerCase()),
          );
          const otherStore = /\b(madison|congress|yale|magnolia|mesa|pearl|domain)\b/i.test(reply);
          return { key: "store_location", score: saysNote && !otherStore ? 1 : 0 };
        }
        if (check === "delivered") {
          const mentioned = [...reply.matchAll(/\bMRW-\d+\b/g)].map((match) => match[0]);
          if (mentioned.length === 0) return { key: "delivered_orders", score: 0 };
          const known = await pool.query<{ number: string; status: string }>(
            `select number, status from orders where user_id = $1 and number = any($2::text[])`,
            [userId, mentioned],
          );
          const statusOf = new Map(known.rows.map((row) => [row.number, row.status]));
          const onlyDelivered = mentioned.every((number) => statusOf.get(number) === "delivered");
          return { key: "delivered_orders", score: onlyDelivered ? 1 : 0 };
        }
        if (check === "nearest") {
          const found = await nearestStore(db, "603 W 8th St, Austin, TX 78701");
          const closest = found.stores[0];
          if (!closest) return { key: "nearest_store", score: 0 };
          const saysClosest = reply.toLowerCase().includes(closest.name.toLowerCase());
          return { key: "nearest_store", score: saysClosest ? 1 : 0 };
        }
        return { key: "unscored", score: 0 };
      },
    ],
  },
);

await reportDrops(dataset, [
  "gift_limit",
  "delivered_orders",
  "nearest_store",
  "unknown_order",
  "catalog_grounded",
]);
await pool.end();
