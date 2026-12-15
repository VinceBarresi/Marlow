import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

type Turn = { role: "user" | "assistant"; content: string };

export function databaseConsoleUrl() {
  const configured = import.meta.env.VITE_DB_CONSOLE_URL?.trim();
  return configured || "http://127.0.0.1:4003";
}

export function Admin() {
  const { user, ready } = useAuth();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const consoleUrl = databaseConsoleUrl();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || pending || user?.role !== "admin") return;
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

  if (!ready) {
    return (
      <p data-testid="admin-status" role="status">
        Checking session…
      </p>
    );
  }

  return (
    <>
      <h1 data-testid="admin-title">Admin</h1>
      {!user ? (
        <section className="panel stack" data-testid="admin-card">
          <p data-testid="admin-status">Sign in to open the database console.</p>
          <Link className="button" to="/login" data-testid="admin-sign-in">
            Sign in
          </Link>
        </section>
      ) : null}
      {user && user.role === "customer" ? (
        <section className="panel stack" data-testid="admin-card">
          <p data-testid="admin-status">Admin only. {user.name} is signed in as a customer.</p>
        </section>
      ) : null}
      {user && user.role === "staff" ? (
        <section className="panel stack" style={{ maxWidth: 520 }} data-testid="admin-card">
          <div data-testid="admin-name">{user.email}</div>
          <p data-testid="admin-status">
            {user.name} can read the database console. Product changes are admin only.
          </p>
          <a className="button" href={consoleUrl} data-testid="admin-console">
            Open the database console
          </a>
        </section>
      ) : null}
      {user?.role === "admin" ? (
        <>
          <p className="lede" data-testid="admin-lede">
            {user.name} can change rows in the database console.
          </p>
          <section className="panel stack" style={{ maxWidth: 520 }} data-testid="admin-card">
            <div data-testid="admin-name">{user.email}</div>
            <p className="hint" data-testid="admin-access">
              Insert, update, and delete are allowed for admins. Schema changes are still refused.
            </p>
            <a className="button" href={consoleUrl} data-testid="admin-console">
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
              Tell it about a new product in a sentence. It picks the next SKU in that category,
              asks for anything still missing, and waits for you to reply yes before it creates the
              product.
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
      ) : null}
    </>
  );
}
