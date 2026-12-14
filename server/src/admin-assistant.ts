import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { traced } from "./trace.js";

type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "staff" | "admin";
};

type Row = Record<string, unknown>;

type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Row[] }>;
};

export type AdminDb = Queryable & {
  connect: () => Promise<Queryable & { release: () => void }>;
};

export type Cache = {
  incr: (key: string) => Promise<number>;
};

type Deps = {
  pool: AdminDb;
  redis: Cache;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<SessionUser | null>;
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
  "You are the Marlow admin assistant.",
  "You add products and edit descriptions. You do not change orders, customers, or stores.",
  "When the admin wants to add a product, call save_product even if they have not given the details yet.",
  "Call save_product with only the fields the admin actually said. Omit the rest.",
  "Never say you could not find a product. You create products, you do not search for them.",
  "A price of $60 is 6000 price cents. You can pass that as priceCents or as price.",
  "Name, category, description, price, and how many we are adding are required. Omit every one the admin did not give.",
  "Do not pass a SKU and do not ask for one. save_product assigns the next SKU from the last product in that category.",
  "Shop categories are Apparel, Bath, Bedroom, Kitchen, Lighting, Office, Outdoor, and Pantry.",
  "Bath mat or bathroom is Bath. A generic word such as mat is not a category, so omit category and the tool will ask which one.",
  "A color or material belongs in the description. Do not invent a description, a price, or a quantity.",
  "If save_product returns missing, ask for those fields and do not invent them.",
  "When onHand is missing, ask how many we are adding.",
  "When the description is missing, ask for one.",
  "When the tool has chosen a SKU, tell the admin that SKU.",
  "Use update_description only for a product that already exists. It needs the SKU and the new description.",
  "After a tool saves or updates, confirm the SKU, name, price, and quantity from the tool result.",
].join(" ");

const tools = [
  {
    type: "function",
    function: {
      name: "save_product",
      description:
        "Create a product from the fields the admin has given. Omit any field they have not said. The tool assigns the next SKU in the category and lists what is still required.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          category: { type: "string" },
          description: { type: "string" },
          priceCents: { type: "integer", description: "Price in cents. $60 is 6000." },
          price: {
            type: "string",
            description: "Dollar price, such as $60, if priceCents was not set.",
          },
          onHand: { type: "integer", description: "How many we are adding." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_description",
      description: "Replace the description of an existing product.",
      parameters: {
        type: "object",
        properties: {
          sku: { type: "string" },
          description: { type: "string" },
        },
      },
    },
  },
];

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function skuOk(sku: string) {
  return sku.length > 0 && sku.length <= 40 && /^[A-Za-z0-9-]+$/.test(sku);
}

function whole(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;
  const number = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(number) || number < 0) return null;
  return number;
}

function priceCentsOf(args: Record<string, unknown>) {
  const cents = whole(args.priceCents);
  if (cents !== undefined) return cents;
  if (args.price === undefined || args.price === null || args.price === "") return undefined;
  const raw = typeof args.price === "number" ? String(args.price) : text(args.price);
  const dollars = Number(raw.replace(/[$,]/g, ""));
  if (!Number.isFinite(dollars) || dollars < 0) return null;
  return Math.round(dollars * 100);
}

type Draft = {
  sku: string;
  name: string;
  category: string;
  description: string;
  priceCents: number | null | undefined;
  onHand: number | null | undefined;
};

function draftFrom(args: Record<string, unknown>): Draft {
  return {
    sku: text(args.sku),
    name: text(args.name),
    category: text(args.category),
    description: text(args.description),
    priceCents: priceCentsOf(args),
    onHand: whole(args.onHand),
  };
}

export function missingProductFields(draft: Draft) {
  const missing: string[] = [];
  if (!draft.name) missing.push("name");
  if (!draft.category) missing.push("category");
  if (!draft.description) missing.push("description");
  if (draft.priceCents === undefined || draft.priceCents === null) missing.push("priceCents");
  if (draft.onHand === undefined || draft.onHand === null) missing.push("onHand");
  return missing;
}

const prefixFor: Record<string, string> = {
  Apparel: "APP",
  Bath: "BTH",
  Bedroom: "BED",
  Kitchen: "KIT",
  Lighting: "LIT",
  Office: "OFF",
  Outdoor: "OUT",
  Pantry: "PAN",
};

export function nextSku(category: string, skus: string[]) {
  let prefix = prefixFor[category] ?? "";
  let best = 10000;
  for (const sku of skus) {
    const match = /^([A-Za-z]+)-(\d+)$/.exec(sku);
    if (!match) continue;
    const number = Number(match[2]);
    if (number >= best) {
      best = number;
      prefix = match[1];
    }
  }
  if (!prefix)
    prefix =
      category
        .replace(/[^A-Za-z]/g, "")
        .slice(0, 3)
        .toUpperCase() || "SKU";
  return `${prefix}-${best + 1}`;
}

function heard(draft: Draft) {
  const product: Record<string, unknown> = {};
  if (draft.sku) product.sku = draft.sku;
  if (draft.name) product.name = draft.name;
  if (draft.category) product.category = draft.category;
  if (draft.description) product.description = draft.description;
  if (typeof draft.priceCents === "number") product.priceCents = draft.priceCents;
  if (typeof draft.onHand === "number") product.onHand = draft.onHand;
  return product;
}

function dollars(cents: number) {
  const amount = (cents / 100).toFixed(2).replace(/\.00$/, "");
  return `$${amount}`;
}

const departments: [string, RegExp][] = [
  ["Apparel", /\bapparel\b/i],
  ["Bath", /\bbath(?:room)?\b/i],
  ["Bedroom", /\bbedroom\b/i],
  ["Kitchen", /\bkitchen\b/i],
  ["Lighting", /\blighting\b/i],
  ["Office", /\boffice\b/i],
  ["Outdoor", /\boutdoor\b/i],
  ["Pantry", /\bpantry\b/i],
];

export function categoryFromWords(text: string) {
  const hits = departments.filter(([, pattern]) => pattern.test(text));
  return hits.length === 1 ? hits[0][0] : "";
}

export function wantsNewProduct(text: string) {
  return /\bnew product\b/i.test(text) || /\b(add|create)\b[^.]{0,40}\bproducts?\b/i.test(text);
}

const ask: Record<string, string> = {
  category:
    "Which category should it be: Apparel, Bath, Bedroom, Kitchen, Lighting, Office, Outdoor, or Pantry?",
  description: "What description should it have?",
  priceCents: "What price should it be?",
  onHand: "How many are we adding?",
  name: "What is the product name?",
};

export function questionFor(missing: string[], product: Record<string, unknown>) {
  const bits: string[] = [];
  if (typeof product.name === "string") bits.push(product.name);
  if (typeof product.category === "string") bits.push(`in ${product.category}`);
  if (typeof product.priceCents === "number") bits.push(`at ${dollars(product.priceCents)}`);
  const intro = bits.length > 0 ? `I have ${bits.join(" ")}.` : "I need a few details.";
  const sku = typeof product.sku === "string" ? ` I'll use ${product.sku}.` : "";
  const description =
    typeof product.description === "string" ? ` Description: ${product.description}.` : "";
  const order = ["category", "description", "priceCents", "onHand", "name"];
  const questions = order.filter((field) => missing.includes(field)).map((field) => ask[field]);
  return `${intro}${sku}${description} ${questions.join(" ")}`.trim();
}

async function assignSku(db: AdminDb, draft: Draft) {
  if (!draft.category) return;
  const found = await db.query(`select sku from products where category = $1`, [draft.category]);
  draft.sku = nextSku(
    draft.category,
    found.rows.map((row) => String(row.sku ?? "")),
  );
}

export async function saveProduct(db: AdminDb, redis: Cache, args: Record<string, unknown>) {
  const draft = draftFrom(args);
  await assignSku(db, draft);
  const missing = missingProductFields(draft);
  if (missing.length > 0) return { saved: false, missing, product: heard(draft) };
  if (draft.priceCents == null || draft.onHand == null) {
    return { saved: false, missing, product: heard(draft) };
  }

  const client = await db.connect();
  try {
    await client.query("begin");
    const existing = await client.query(`select 1 from products where sku = $1`, [draft.sku]);
    if (existing.rows[0]) {
      await client.query("rollback");
      return {
        saved: false,
        error: "A product with that SKU already exists.",
        product: heard(draft),
      };
    }
    await client.query(
      `insert into products (sku, name, category, description, price_cents)
       values ($1, $2, $3, $4, $5)`,
      [draft.sku, draft.name, draft.category, draft.description, draft.priceCents],
    );
    await client.query(
      `insert into inventory (sku, on_hand, reserved, reorder_point, bin)
       values ($1, $2, 0, $3, $4)`,
      [draft.sku, draft.onHand, 0, "RECEIVING"],
    );
    await client.query("commit");
    await redis.incr("cache:version");
    return {
      saved: true,
      product: {
        sku: draft.sku,
        name: draft.name,
        category: draft.category,
        description: draft.description,
        priceCents: draft.priceCents,
        onHand: draft.onHand,
        reserved: 0,
        available: draft.onHand,
      },
    };
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateDescription(db: AdminDb, redis: Cache, args: Record<string, unknown>) {
  const sku = text(args.sku);
  const description = text(args.description);
  const missing: string[] = [];
  if (!skuOk(sku)) missing.push("sku");
  if (!description) missing.push("description");
  if (missing.length > 0) return { updated: false, missing };

  const updated = await db.query(
    `update products p
     set description = $2
     where p.sku = $1
     returning p.sku, p.name, p.description, p.price_cents`,
    [sku, description],
  );
  const row = updated.rows[0];
  if (!row) return { updated: false, error: "Product not found." };
  await redis.incr("cache:version");
  return {
    updated: true,
    product: {
      sku: row.sku,
      name: row.name,
      description: row.description,
      priceCents: row.price_cents,
    },
  };
}

function readMessages(body: unknown) {
  const messages = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const turns: Turn[] = [];
  for (const message of messages.slice(-12)) {
    const role = (message as { role?: unknown }).role;
    const content = (message as { content?: unknown }).content;
    if (
      (role !== "user" && role !== "assistant") ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return null;
    }
    turns.push({ role, content: content.trim() });
  }
  if (turns.at(-1)?.role !== "user") return null;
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

async function runTool(db: AdminDb, redis: Cache, call: ToolCall, userText: string) {
  const name = call.function?.name;
  const args = argsOf(call);
  if (name === "save_product") {
    const stated = categoryFromWords(userText);
    const next = { ...args };
    if (stated) next.category = stated;
    else delete next.category;
    return saveProduct(db, redis, next);
  }
  if (name === "update_description") return updateDescription(db, redis, args);
  return { error: "Unknown tool." };
}

function replyFrom(name: string | undefined, result: Record<string, unknown>) {
  if (name === "save_product") {
    const product = (result.product ?? {}) as Record<string, unknown>;
    if (result.saved === true) {
      const price = typeof product.priceCents === "number" ? dollars(product.priceCents) : "";
      return `Added ${product.name} (${product.sku}) in ${product.category} at ${price}, ${product.onHand} on hand. ${product.description}`;
    }
    if (typeof result.error === "string") return result.error;
    if (Array.isArray(result.missing)) return questionFor(result.missing as string[], product);
  }
  if (name === "update_description") {
    const product = (result.product ?? {}) as Record<string, unknown>;
    if (result.updated === true)
      return `Updated the description for ${product.sku}. ${product.description}`;
    if (typeof result.error === "string") return result.error;
    if (Array.isArray(result.missing)) {
      return questionFor(result.missing as string[], {});
    }
  }
  return null;
}

export async function runAdminAssistant(
  db: AdminDb,
  redis: Cache,
  turns: Turn[],
  chat: (messages: ModelMessage[]) => Promise<ModelMessage> = ollamaChat,
  userId = "admin",
) {
  const metadata = { user_id: userId };
  const ask = traced("ollama", "llm", metadata, chat);
  const userText = turns
    .filter((turn) => turn.role === "user")
    .map((turn) => turn.content)
    .join("\n");
  const execute = traced("admin_assistant", "chain", metadata, async () => {
    const messages: ModelMessage[] = [{ role: "system", content: system }, ...turns];
    for (let round = 0; round < 4; round += 1) {
      const message = await ask(messages);
      const calls = message.tool_calls ?? [];
      if (calls.length === 0) {
        if (wantsNewProduct(userText)) {
          const price = userText.match(/\$\s*(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*\$/);
          const stated = categoryFromWords(userText);
          const result = await saveProduct(db, redis, {
            ...(stated ? { category: stated } : {}),
            ...(price ? { price: price[1] ?? price[2] } : {}),
          });
          const reply = replyFrom("save_product", result);
          if (reply) return reply;
        }
        return message.content?.trim() || "I don't have a reply for that.";
      }
      messages.push(message);
      for (const call of calls) {
        const result = await traced(call.function?.name ?? "admin_tool", "tool", metadata, () =>
          runTool(db, redis, call, userText),
        )();
        const reply = replyFrom(call.function?.name, result);
        if (reply) return reply;
        messages.push({
          role: "tool",
          tool_name: call.function?.name,
          content: JSON.stringify(result),
        });
      }
    }
    return "I couldn't finish that.";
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

export async function registerAdminAssistant(
  app: FastifyInstance,
  { pool, redis, requireUser }: Deps,
) {
  app.post("/api/admin/assistant", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    if (user.role !== "admin") return reply.code(403).send({ error: "Admin only." });
    const turns = readMessages(request.body);
    if (!turns) return reply.code(400).send({ error: "Ask a question." });
    try {
      const content = await runAdminAssistant(pool, redis, turns, ollamaChat, user.id);
      return { message: { role: "assistant", content } };
    } catch {
      return reply.code(503).send({
        error: "The admin assistant is unavailable. Start Ollama and pull llama3.2.",
      });
    }
  });
}
