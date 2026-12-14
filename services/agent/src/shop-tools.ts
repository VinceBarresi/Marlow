import { tool } from "@langchain/core/tools";
import pg from "pg";
import {
  listOrders,
  lookupOrder,
  lookupProduct,
  nearestStore,
  searchShop,
  type Sql,
} from "../../../server/src/assistant.js";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://datalab:datalab@localhost:5432/datalab",
});

const db: Sql = {
  query: (sql, params) => pool.query(sql, params),
};

let customer: Promise<string> | undefined;

function demoCustomer() {
  customer ??= pool
    .query<{ id: string }>("select id from users where email = $1", ["customer@marlow.test"])
    .then((result) => {
      const id = result.rows[0]?.id;
      if (!id) throw new Error("customer@marlow.test is not in the shop database");
      return id;
    });
  return customer;
}

const schema = (properties: Record<string, { type: string }>, required: string[]) => ({
  type: "object" as const,
  properties,
  required,
});

export const shopTools = [
  tool(async ({ query }: { query: string }) => JSON.stringify(await lookupProduct(db, query)), {
    name: "lookup_product",
    description: "Find products by name or SKU, including how many are available.",
    schema: schema({ query: { type: "string" } }, ["query"]),
  }),
  tool(
    async ({ number }: { number: string }) => {
      const userId = await demoCustomer();
      return JSON.stringify(await lookupOrder(db, userId, number));
    },
    {
      name: "order_status",
      description: "Look up one order by its number for the demo customer customer@marlow.test.",
      schema: schema({ number: { type: "string" } }, ["number"]),
    },
  ),
  tool(
    async ({ status }: { status?: string }) => {
      const userId = await demoCustomer();
      return JSON.stringify(await listOrders(db, userId, status ?? ""));
    },
    {
      name: "list_orders",
      description: "List orders for the demo customer. Use status delivered for delivered orders.",
      schema: schema({ status: { type: "string" } }, []),
    },
  ),
  tool(
    async ({ address }: { address: string }) => JSON.stringify(await nearestStore(db, address)),
    {
      name: "nearest_store",
      description: "Find the Marlow store closest to a street address.",
      schema: schema({ address: { type: "string" } }, ["address"]),
    },
  ),
  tool(async ({ query }: { query: string }) => JSON.stringify(await searchShop(db, query)), {
    name: "search_shop",
    description:
      "Search store notes and shop policies for parking, pickup, gift messages, returns, and shipping.",
    schema: schema({ query: { type: "string" } }, ["query"]),
  }),
];
