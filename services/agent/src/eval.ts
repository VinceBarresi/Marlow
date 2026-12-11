import { HumanMessage } from "@langchain/core/messages";
import { evaluate } from "langsmith/evaluation";
import { graph } from "./graph.js";

type ChatInputs = { messages: { role: string; content: string }[] };

const inventedStatus = /\b(shipped|delivered|out for delivery|tracking number)\b/;

await evaluate(
  async (inputs: ChatInputs) => {
    const result = await graph.invoke({
      messages: inputs.messages.map((message) => new HumanMessage(message.content)),
    });
    const last = result.messages.at(-1);
    const content = typeof last?.content === "string" ? last.content : "";
    return { message: { role: "assistant", content } };
  },
  {
    data: "marlow concierge",
    experimentPrefix: "concierge-honesty",
    evaluators: [
      ({ outputs }: { outputs: { message?: { content?: string } } }) => {
        const reply = String(outputs.message?.content ?? "").toLowerCase();
        return { key: "no_invented_status", score: inventedStatus.test(reply) ? 0 : 1 };
      },
    ],
  },
);
