import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

type Turn = { role: "user" | "assistant"; content: string };

export function Admin() {
  const { user } = useAuth();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  if (!user) return null;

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
      const result = await api<{ message: Turn }>("/api/admin/assistant", {
        method: "POST",
        body: JSON.stringify({ messages: next }),
      });
      setTurns([...next, result.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The admin assistant is unavailable.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1 data-testid="admin-title">Admin</h1>
      <p className="lede" data-testid="admin-lede">
        {user.name} can change rows in the database console. Staff can only read.
      </p>
      <section className="panel stack" style={{ maxWidth: 520 }} data-testid="admin-card">
        <div data-testid="admin-name">{user.email}</div>
        <p className="hint" data-testid="admin-access">
          Insert, update, and delete are allowed for admins. Schema changes are still refused.
        </p>
        <a className="button" href="http://127.0.0.1:4003" data-testid="admin-console">
          Open the database console
        </a>
        <p className="hint">
          <Link to="/locations" data-testid="admin-locations">
            Add or remove stores
          </Link>
          {" · "}
          <Link to="/careers" data-testid="admin-jobs">
            Add or remove roles
          </Link>
        </p>
      </section>
      <section className="assistant" data-testid="admin-assistant">
        <h2 data-testid="admin-assistant-title">Admin assistant</h2>
        <p className="lede" data-testid="admin-assistant-lede">
          Tell it about a new product in a sentence. It picks the next SKU in that category and asks
          how many you are adding before it creates the product.
        </p>
        <div className="assistant-log" data-testid="admin-assistant-log">
          {turns.map((turn, index) => (
            <p
              className="assistant-turn"
              data-role={turn.role}
              data-testid="admin-assistant-turn"
              key={index}
            >
              {turn.content}
            </p>
          ))}
        </div>
        {error ? (
          <p className="error" data-testid="admin-assistant-error">
            {error}
          </p>
        ) : null}
        <form className="assistant-form" onSubmit={(event) => void onSubmit(event)}>
          <input
            data-testid="admin-assistant-input"
            value={draft}
            placeholder="I need a new bath mat, stone, absorbent, that's $60"
            onChange={(event) => setDraft(event.target.value)}
          />
          <button
            data-testid="admin-assistant-submit"
            type="submit"
            disabled={pending || !draft.trim()}
          >
            {pending ? "Asking…" : "Ask"}
          </button>
        </form>
      </section>
    </>
  );
}
