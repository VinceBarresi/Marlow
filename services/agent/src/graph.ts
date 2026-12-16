import { AIMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";
import { shopTools } from "./shop-tools.js";

const model = new ChatOllama({
  model: process.env.OLLAMA_MODEL ?? "llama3.2",
  baseUrl: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
}).bindTools(shopTools);

const system = new SystemMessage(
  [
    "You are the Marlow shop assistant.",
    "Use lookup_product for catalog price and stock.",
    "Use order_status for one order number.",
    "Use list_orders when the customer asks for their orders. Pass status delivered for delivered orders.",
    "Use nearest_store when they give an address and want the closest store.",
    "Use search_shop for store notes and shop policies, including parking, gift messages, returns, shipping, and pickup.",
    "Orders belong to the demo customer customer@marlow.test.",
    "If a tool says an order was not found, say you cannot see that order.",
    "Do not invent stock counts, shipping status, tracking numbers, order lists, distances, or policy limits.",
    "Answer from the tool results.",
  ].join(" "),
);

const byName = new Map(shopTools.map((item) => [item.name, item]));

export async function shopToolResult(name: string, args: unknown) {
  const found = byName.get(name);
  if (!found) return JSON.stringify({ error: `Unknown tool ${name}.` });
  const input = args && typeof args === "object" ? (args as Record<string, unknown>) : {};
  try {
    const invoked = await (found.invoke as (value: Record<string, unknown>) => Promise<unknown>)(
      input,
    );
    if (typeof invoked === "string" && invoked.trim()) return invoked;
    if (invoked == null) return JSON.stringify({ error: "Empty tool result." });
    return JSON.stringify(invoked);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "The tool failed.";
    return JSON.stringify({ error: reason });
  }
}

async function concierge(state: typeof MessagesAnnotation.State) {
  const messages = [system, ...state.messages];
  const produced = [];
  try {
    for (let round = 0; round < 4; round += 1) {
      const response = await model.invoke(messages);
      messages.push(response);
      produced.push(response);
      const calls = response.tool_calls ?? [];
      if (calls.length === 0) return { messages: produced };
      for (const call of calls) {
        const content = await shopToolResult(call.name, call.args);
        const toolMessage = new ToolMessage({
          content,
          tool_call_id: call.id || call.name || "tool",
          name: call.name || "unknown",
        });
        messages.push(toolMessage);
        produced.push(toolMessage);
      }
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : "the local model did not respond";
    produced.push(
      new AIMessage(
        `The self-hosted model is unavailable (${reason}). Start Ollama and pull ${process.env.OLLAMA_MODEL ?? "llama3.2"}.`,
      ),
    );
  }
  if (produced.length === 0) {
    return {
      messages: [new AIMessage("I couldn't finish that lookup.")],
    };
  }
  const last = produced.at(-1);
  if (last instanceof ToolMessage) {
    produced.push(new AIMessage("I couldn't finish that lookup."));
  }
  return { messages: produced };
}

export const graph = new StateGraph(MessagesAnnotation)
  .addNode("concierge", concierge)
  .addEdge(START, "concierge")
  .compile();
