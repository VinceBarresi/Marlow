import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api";
import { Empty } from "./Empty";
import { money } from "./format";

type WishlistItem = {
  sku: string;
  name: string;
  priceCents: number;
  available: number;
};

export function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const result = await api<{ items: WishlistItem[] }>("/api/wishlist");
      setItems(result.items);
      setReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load wishlist.");
      setReady(true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function remove(sku: string) {
    if (!window.confirm(`Remove ${sku} from your wishlist?`)) return;
    setError("");
    try {
      await api(`/api/wishlist/items/${encodeURIComponent(sku)}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove item.");
    }
  }

  if (!ready) return <p data-testid="wishlist-loading">Loading wishlist…</p>;
  if (error && items.length === 0) {
    return (
      <p className="error" data-testid="wishlist-error">
        {error}
      </p>
    );
  }

  return (
    <>
      <h1 data-testid="wishlist-title">Wishlist</h1>
      <p className="lede" data-testid="wishlist-lede">
        Save products for later. Remove with confirmation.
      </p>
      {error ? (
        <p className="error" data-testid="wishlist-error">
          {error}
        </p>
      ) : null}
      {items.length === 0 ? (
        <Empty
          message="Your wishlist is empty. Browse the shop and save a product."
          testId="wishlist-empty"
        />
      ) : (
        <ul className="list" data-testid="wishlist-list">
          {items.map((item) => (
            <li key={item.sku} data-testid={`wishlist-item-${item.sku}`}>
              <div className="row">
                <div>
                  <Link to={`/products/${item.sku}`} data-testid={`wishlist-link-${item.sku}`}>
                    {item.name}
                  </Link>
                  <p className="muted">
                    {item.sku} · {money(item.priceCents)} · {item.available} available
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={`wishlist-remove-${item.sku}`}
                  onClick={() => void remove(item.sku)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
