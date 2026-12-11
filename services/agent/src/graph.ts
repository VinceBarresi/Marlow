import { AIMessage, SystemMessage } from "@langchain/core/messages";
import { MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";

const model = new ChatOllama({
  model: process.env.OLLAMA_MODEL ?? "llama3.2",
  baseUrl: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
});

const system = new SystemMessage(
  "You are the Marlow shop assistant. Answer briefly about products, orders, and the store. If you do not know, say so.",
);

async function concierge(state: typeof MessagesAnnotation.State) {
  try {
    const response = await model.invoke([system, ...state.messages]);
    return { messages: [response] };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "the local model did not respond";
    return {
      messages: [
        new AIMessage(
          `The self-hosted model is unavailable (${reason}). Start Ollama and pull ${process.env.OLLAMA_MODEL ?? "llama3.2"}.`,
        ),
      ],
    };
  }
}

export const graph = new StateGraph(MessagesAnnotation)
  .addNode("concierge", concierge)
  .addEdge(START, "concierge")
  .compile();
