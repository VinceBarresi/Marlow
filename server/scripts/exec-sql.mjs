import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL ?? "postgres://datalab:datalab@localhost:5432/datalab";
const name = new URL(url).pathname.replace(/^\//, "").split("/")[0];
if (name !== "datalab") {
  console.error(
    `Refusing to reseed database "${name}". Evals only reset the local datalab database.`,
  );
  process.exit(1);
}

const sql = readFileSync(0, "utf8");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(sql);
} finally {
  await client.end();
}
