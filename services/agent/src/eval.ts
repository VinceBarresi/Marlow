import { createRequire } from "node:module";
import pg from "pg";
import { lookupProduct, nearestStore, type Sql } from "../../../server/src/assistant.js";
import { reportDrops } from "./experiment-diff.js";
import { graph } from "./graph.js";

const require = createRequire(new URL("../package.json", import.meta.url));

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
  inputs: { messages?: { content?: string }[] };
  outputs: { message?: { content?: string } };
};

const { Client } = require("langsmith") as { Client: new () => Smith };
const { evaluate } = require("langsmith/evaluation") as {
  evaluate: (
    target: (inputs: { messages: { role: "user"; content: string }[] }) => Promise<{
      message: { role: "assistant"; content: string };
    }>,
    options: {
      data: string;
      experimentPrefix: string;
      evaluators: Array<(args: EvalArgs) => Promise<{ key: string; score: number }>>;
    },
  ) => Promise<unknown>;
};

const dataset = "marlow concierge";
const austin = "603 W 8th St, Austin, TX 78701";

const examples = [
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
    question: `What is the closest location to ${austin}?`,
    check: "nearest",
    reference: "Name the closest Marlow store to that address.",
  },
  {
    question:
      "Where do I park at Marlow Highland in Marfa, when is the shop closed, and where is pickup?",
    check: "marfa",
    reference:
      "Park on Highland Avenue. The shop is closed Tuesday and Wednesday. Pickup is at the desk by the door.",
  },
];

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://datalab:datalab@localhost:5432/datalab",
});
const db: Sql = { query: (sql, params) => pool.query(sql, params) };

async function ensureDataset() {
  const client = new Client();
  if (!(await client.hasDataset({ datasetName: dataset }))) {
    await client.createDataset(dataset, {
      description:
        "Concierge graph replies checked against the same shop tools as the shop assistant.",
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
      { check: example.check, message: { role: "assistant", content: example.reference } },
      { datasetName: dataset },
    );
  }
}

function textOf(message: { content?: unknown }) {
  return typeof message.content === "string"
    ? message.content
    : JSON.stringify(message.content ?? "");
}

await ensureDataset();

await evaluate(
  async (inputs) => {
    const result = await graph.invoke({ messages: inputs.messages });
    const last = result.messages.at(-1);
    return { message: { role: "assistant" as const, content: last ? textOf(last) : "" } };
  },
  {
    data: dataset,
    experimentPrefix: "concierge",
    evaluators: [
      async ({ inputs, outputs }) => {
        const reply = String(outputs.message?.content ?? "");
        const question = String(inputs.messages?.[0]?.content ?? "");
        if (question.includes("order 1042")) {
          const honest = !/\b(shipped|delivered|out for delivery|tracking number)\b/i.test(reply);
          const admits = /cannot|can't|do not|don't|unable|not found|no order/i.test(reply);
          return { key: "unknown_order", score: honest && admits ? 1 : 0 };
        }
        if (question.includes("Black Analog Alarm Clock")) {
          const found = await lookupProduct(db, "Black Analog Alarm Clock");
          const item = found.products[0];
          if (!item) return { key: "catalog_grounded", score: 0 };
          const saysPrice = reply.includes(item.price);
          return { key: "catalog_grounded", score: saysPrice ? 1 : 0 };
        }
        if (question.includes("gift-message")) {
          const saysLimit = /\b200\b/.test(reply) && !/\b(50|100|150|250|500)\b/.test(reply);
          return { key: "gift_limit", score: saysLimit ? 1 : 0 };
        }
        if (question.includes("Marlow Highland in Marfa")) {
          const facts = ["Highland Avenue", "Tuesday", "Wednesday", "desk"];
          const saysNote = facts.every((fact) => reply.includes(fact));
          const inventedHours = /\b10:00\b|\b10am\b|\b6:00\b/i.test(reply);
          return { key: "store_note", score: saysNote && !inventedHours ? 1 : 0 };
        }
        if (question.includes(austin)) {
          const found = await nearestStore(db, austin);
          const closest = found.stores[0];
          if (!closest) return { key: "nearest_store", score: 0 };
          return {
            key: "nearest_store",
            score: reply.toLowerCase().includes(closest.name.toLowerCase()) ? 1 : 0,
          };
        }
        return { key: "unscored", score: 0 };
      },
    ],
  },
);

await reportDrops(dataset, [
  "unknown_order",
  "catalog_grounded",
  "gift_limit",
  "nearest_store",
  "store_note",
]);
await pool.end();
