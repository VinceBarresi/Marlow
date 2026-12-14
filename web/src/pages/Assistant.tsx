import { FormEvent, useState } from "react";
import { api } from "../api";

type Turn = { role: "user" | "assistant"; content: string };

export function Assistant() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || pending) return;
    const next = [...turns, { role: "user" as const, content }];
    setTurns(next);
    setDraft("");
    setError("");
    setPending(true);
    try {
      const result = await api<{ message: Turn }>("/api/assistant", {
        method: "POST",
        body: JSON.stringify({ messages: next }),
      });
      setTurns([...next, result.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The shop assistant is unavailable.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="assistant" data-testid="assistant-page">
      <h1 data-testid="assistant-title">Assistant</h1>
      <p className="lede" data-testid="assistant-lede">
        An agent for the shop. It looks up products, your orders, the nearest store, store notes,
        and shop policies, then answers from what it finds.
      </p>
      <div className="assistant-log" data-testid="assistant-log">
        {turns.map((turn, index) => (
          <p
            className="assistant-turn"
            data-role={turn.role}
            data-testid="assistant-turn"
            key={index}
          >
            {turn.content}
          </p>
        ))}
      </div>
      {error ? (
        <p className="error" data-testid="assistant-error">
          {error}
        </p>
      ) : null}
      <form className="assistant-form" onSubmit={(event) => void onSubmit(event)}>
        <input
          data-testid="assistant-input"
          value={draft}
          placeholder="Where is my order?"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button data-testid="assistant-submit" type="submit" disabled={pending || !draft.trim()}>
          {pending ? "Asking…" : "Ask"}
        </button>
      </form>
    </section>
  );
}
