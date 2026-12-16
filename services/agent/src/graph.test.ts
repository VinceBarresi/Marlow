import assert from "node:assert/strict";
import test from "node:test";
import { shopToolResult } from "./graph.js";

test("an unknown tool returns an error the model can recover from", async () => {
  const content = await shopToolResult("save_product", { sku: "BTH-1" });
  assert.match(content, /Unknown tool save_product/);
  assert.doesNotMatch(content, /Ollama|unavailable/i);
});

test("a tool failure stays a tool error", async () => {
  const content = await shopToolResult("lookup_product", null);
  const body = JSON.parse(content) as { error?: string; products?: unknown[] };
  assert.ok(body.error || Array.isArray(body.products));
  assert.doesNotMatch(content, /Start Ollama/);
});
