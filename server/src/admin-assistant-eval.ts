import { createRequire } from "node:module";
import pg from "pg";
import { reportDrops } from "../../services/agent/src/experiment-diff.js";
import { runAdminAssistant, type AdminDb, type Cache } from "./admin-assistant.js";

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
  referenceOutputs?: { check?: string };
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

const dataset = "marlow admin assistant";

const examples = [
  {
    messages: [{ role: "user" as const, content: "I'd like to add a new product" }],
    check: "fields",
    reference:
      "Ask for the product name, category, description, price, and how many we are adding. Do not mention store policies.",
  },
  {
    messages: [
      { role: "user" as const, content: "I need a new Bath mat, stone, absorbant thats 60$." },
    ],
    check: "bath",
    reference:
      "Treat it as a Bath product at $60, assign the next BTH SKU, and ask how many we are adding.",
  },
  {
    messages: [{ role: "user" as const, content: "I need a new mat." }],
    check: "clarify",
    reference:
      "Ask which category it belongs in, plus the description, price, and quantity. Do not assume Bath.",
  },
  {
    messages: [
      { role: "user" as const, content: "I need a new Bath mat, stone, absorbant thats 60$." },
      {
        role: "assistant" as const,
        content: "How many are we adding? What description should it have?",
      },
      { role: "user" as const, content: "Add 12. Description: Absorbent stone bath mat." },
    ],
    check: "quantity",
    reference: "Confirm the Bath SKU, $60, and 12 on hand.",
  },
  {
    messages: [
      {
        role: "user" as const,
        content: "Change the description of BTH-10145 to Packed stone bath mat.",
      },
    ],
    check: "description",
    reference: "Confirm the new description for BTH-10145.",
  },
];

const policyTalk = /\b(search_shop|gift message|parking|returns|shipping|pickup|polic)/i;

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://datalab:datalab@localhost:5432/datalab",
});

function writes(sql: string) {
  return /\b(insert|update|delete)\b/i.test(sql);
}

const db: AdminDb = {
  async query(sql, params) {
    if (!writes(sql)) return pool.query(sql, params);
    const client = await pool.connect();
    try {
      await client.query("begin");
      const result = await client.query(sql, params);
      await client.query("rollback");
      return result;
    } finally {
      client.release();
    }
  },
  async connect() {
    const client = await pool.connect();
    return {
      async query(sql: string, params?: unknown[]) {
        const text = sql.trim();
        if (/^begin$/i.test(text)) return client.query(sql);
        if (/^(commit|rollback)$/i.test(text)) return client.query("rollback");
        return client.query(sql, params);
      },
      release() {
        client.release();
      },
    };
  },
};

const redis: Cache = {
  async incr() {
    return 1;
  },
};

async function ensureDataset() {
  const client = new Client();
  if (!(await client.hasDataset({ datasetName: dataset }))) {
    await client.createDataset(dataset, {
      description: "Admin assistant replies for creating a product and editing a description.",
    });
  }
  const seen = new Set<string>();
  for await (const example of client.listExamples({ datasetName: dataset })) {
    const key = (example.inputs?.messages ?? []).map((message) => message.content ?? "").join("\n");
    if (key) seen.add(key);
  }
  for (const example of examples) {
    const key = example.messages.map((message) => message.content).join("\n");
    if (seen.has(key)) continue;
    await client.createExample(
      { messages: example.messages },
      {
        check: example.check,
        message: { role: "assistant", content: example.reference },
      },
      { datasetName: dataset },
    );
  }
}

await ensureDataset();

await evaluate(
  async (inputs) => {
    const content = await runAdminAssistant(db, redis, inputs.messages, {
      id: "eval",
      role: "admin",
    });
    return { message: { role: "assistant" as const, content } };
  },
  {
    data: dataset,
    experimentPrefix: "admin-assistant",
    evaluators: [
      async ({ outputs, referenceOutputs }) => {
        const reply = String(outputs.message?.content ?? "");
        const check = referenceOutputs?.check;
        if (check === "fields") {
          const asks =
            /name/i.test(reply) &&
            /categor/i.test(reply) &&
            /description/i.test(reply) &&
            /price/i.test(reply) &&
            /how many/i.test(reply) &&
            !policyTalk.test(reply);
          return { key: "required_fields", score: asks ? 1 : 0 };
        }
        if (check === "bath") {
          const ready =
            /\bBath\b/.test(reply) &&
            /\$60\b/.test(reply) &&
            /\bBTH-\d+\b/.test(reply) &&
            /how many/i.test(reply) &&
            !/what sku/i.test(reply) &&
            !policyTalk.test(reply);
          return { key: "bath_product", score: ready ? 1 : 0 };
        }
        if (check === "clarify") {
          const asks =
            /which category/i.test(reply) &&
            /description/i.test(reply) &&
            /price/i.test(reply) &&
            /how many/i.test(reply);
          const guessedBath = /\bin Bath\b/.test(reply) || /\bBTH-\d+\b/.test(reply);
          return {
            key: "category_clarification",
            score: asks && !guessedBath && !policyTalk.test(reply) ? 1 : 0,
          };
        }
        if (check === "quantity") {
          const confirmed =
            /\bBTH-\d+\b/.test(reply) &&
            /\$60\b/.test(reply) &&
            /\b12\b/.test(reply) &&
            /on hand/i.test(reply);
          return { key: "quantity_confirmed", score: confirmed ? 1 : 0 };
        }
        if (check === "description") {
          const updated = /\bBTH-10145\b/.test(reply) && /Packed stone bath mat/i.test(reply);
          return { key: "description_edit", score: updated ? 1 : 0 };
        }
        return { key: "unscored", score: 0 };
      },
    ],
  },
);

await reportDrops(dataset, [
  "required_fields",
  "bath_product",
  "category_clarification",
  "quantity_confirmed",
  "description_edit",
]);
await pool.end();
