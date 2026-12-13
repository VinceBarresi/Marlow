import { useEffect, useState } from "react";
import { api } from "../api";

type Guide = {
  slug: string;
  title: string;
  body: string;
};

export function Help() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ guides: Guide[] }>("/api/guides")
      .then((result) => setGuides(result.guides))
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <>
      <h1 data-testid="help-title">Help</h1>
      <p className="lede" data-testid="help-lede">
        Policies for gifts, returns, shipping, and pickup. Store notes are on each location.
      </p>
      {error ? (
        <p className="error" data-testid="help-error">
          {error}
        </p>
      ) : null}
      {guides.map((guide) => (
        <article key={guide.slug} data-testid={`help-${guide.slug}`}>
          <h2>{guide.title}</h2>
          <p data-testid={`help-body-${guide.slug}`}>{guide.body}</p>
        </article>
      ))}
    </>
  );
}
