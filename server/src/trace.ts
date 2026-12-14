import { traceable } from "langsmith/traceable";

type RunType = "chain" | "llm" | "tool";

export function traced<Args extends unknown[], Result>(
  name: string,
  runType: RunType,
  metadata: Record<string, string>,
  fn: (...args: Args) => Promise<Result>,
) {
  if (process.env.LANGSMITH_TRACING !== "true" || !process.env.LANGSMITH_API_KEY) return fn;
  return traceable(fn, {
    name,
    run_type: runType,
    metadata,
    tags: ["marlow"],
  });
}
