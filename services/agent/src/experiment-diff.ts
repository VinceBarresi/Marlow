import { createRequire } from "node:module";

const require = createRequire(new URL("../package.json", import.meta.url));

type Feedback = { key?: string; score?: number | boolean | null };
type Session = { name?: string; start_time?: string | number };

type Smith = {
  listProjects(args: { referenceDatasetName: string }): AsyncIterable<Session>;
  listRuns(args: { projectName: string; isRoot: boolean }): AsyncIterable<{ id: string }>;
  listFeedback(args: { runIds: string[] }): AsyncIterable<Feedback>;
};

const { Client } = require("langsmith") as { Client: new () => Smith };

async function meanScores(client: Smith, projectName: string) {
  const totals = new Map<string, { sum: number; count: number }>();
  for await (const run of client.listRuns({ projectName, isRoot: true })) {
    for await (const item of client.listFeedback({ runIds: [run.id] })) {
      if (!item.key || typeof item.score !== "number") continue;
      const current = totals.get(item.key) ?? { sum: 0, count: 0 };
      current.sum += item.score;
      current.count += 1;
      totals.set(item.key, current);
    }
  }
  const means = new Map<string, number>();
  for (const [key, total] of totals) means.set(key, total.sum / total.count);
  return means;
}

export async function reportDrops(datasetName: string, keys: string[]) {
  try {
    const client = new Client();
    const projects: Session[] = [];
    for await (const project of client.listProjects({ referenceDatasetName: datasetName })) {
      if (project.name) projects.push(project);
    }
    const started = (session: Session) => {
      const value = session.start_time;
      const parsed = typeof value === "number" ? value : Date.parse(String(value ?? ""));
      return Number.isFinite(parsed) ? parsed : 0;
    };
    projects.sort((left, right) => started(right) - started(left));
    const current = projects[0];
    const previous = projects[1];
    if (!current?.name || !previous?.name) {
      console.log(`No previous experiment for ${datasetName}.`);
      return;
    }
    let now = await meanScores(client, current.name);
    for (let attempt = 0; attempt < 5 && keys.some((key) => !now.has(key)); attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      now = await meanScores(client, current.name);
    }
    const before = await meanScores(client, previous.name);
    for (const key of keys) {
      const next = now.get(key);
      const prior = before.get(key);
      if (next === undefined) continue;
      if (prior === undefined) {
        console.log(`${key}: ${next}`);
        continue;
      }
      const dropped = next < prior ? " dropped" : "";
      console.log(`${key}${dropped}: ${prior} -> ${next}`);
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : "comparison failed";
    console.log(`Could not compare experiments for ${datasetName}: ${reason}`);
  }
}
