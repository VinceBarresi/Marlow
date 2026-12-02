import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "./api";
import { money } from "./format";
import type { Product } from "./types";

type Me = { id: string; email: string; name: string; role: string };

export function ProductPage() {
  const { sku = "" } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistMsg, setWishlistMsg] = useState("");
  const [reviews, setReviews] = useState<
    { id: string; rating: number; body: string; author: string; hidden: boolean }[]
  >([]);
  const [reviewAverage, setReviewAverage] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState(0);
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  useEffect(() => {
    let stop = false;
    api<{ user: Me }>("/api/me")
      .then((result) => {
        if (!stop) setRole(result.user.role);
      })
      .catch(() => {
        if (!stop) setRole(null);
      });
    return () => {
      stop = true;
    };
  }, []);

  useEffect(() => {
    let stop = false;
    api<{ product: Product }>(`/api/products/${sku}`)
      .then((result) => {
        if (!stop) setProduct(result.product);
      })
      .catch((err: Error) => {
        if (!stop) setError(err.message);
      });
    api<{ items: { sku: string }[] }>("/api/wishlist")
      .then((result) => {
        if (!stop) setWishlisted(result.items.some((item) => item.sku === sku));
      })
      .catch(() => {
        if (!stop) setWishlisted(false);
      });
    return () => {
      stop = true;
    };
  }, [sku]);

  function loadReviews() {
    api<{
      average: number | null;
      count: number;
      reviews: { id: string; rating: number; body: string; author: string; hidden: boolean }[];
    }>(`/api/products/${sku}/reviews`)
      .then((result) => {
        setReviews(result.reviews ?? []);
        setReviewAverage(result.average ?? null);
        setReviewCount(result.count ?? 0);
      })
      .catch(() => {
        setReviews([]);
      });
  }

  useEffect(loadReviews, [sku]);

  async function toggleWishlist() {
    setWishlistMsg("");
    try {
      if (wishlisted) {
        if (!window.confirm(`Remove ${sku} from your wishlist?`)) return;
        await api(`/api/wishlist/items/${encodeURIComponent(sku)}`, { method: "DELETE" });
        setWishlisted(false);
        setWishlistMsg("Removed from wishlist.");
      } else {
        await api("/api/wishlist/items", { method: "PUT", body: JSON.stringify({ sku }) });
        setWishlisted(true);
        setWishlistMsg("Saved to wishlist.");
      }
    } catch (err) {
      setWishlistMsg(err instanceof Error ? err.message : "Wishlist update failed.");
    }
  }

  async function replaceImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setUploadMessage("");
    const form = event.currentTarget;
    const input = form.elements.namedItem("image") as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      setError("Choose an image file.");
      return;
    }
    const body = new FormData();
    body.set("file", file);
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(sku)}/image`, {
        method: "POST",
        credentials: "include",
        body,
      });
      const text = await response.text();
      const data = text
        ? (JSON.parse(text) as { error?: string; image?: { imageUrl: string; id: string } })
        : null;
      if (!response.ok) {
        throw new Error(data?.error ?? response.statusText);
      }
      if (data?.image) {
        setProduct((current) =>
          current
            ? {
                ...current,
                imageId: data.image!.id,
                imageUrl: `${data.image!.imageUrl}?t=${Date.now()}`,
              }
            : current,
        );
      }
      setUploadMessage("Image replaced.");
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image.");
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/cart/items", { method: "PUT", body: JSON.stringify({ sku, quantity }) });
      navigate("/cart");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to cart.");
    }
  }

  if (error && !product)
    return (
      <p className="error" data-testid="product-error">
        {error}
      </p>
    );
  if (!product) return <p data-testid="product-loading">Loading product…</p>;

  const canUpload = role === "staff" || role === "admin";

  return (
    <>
      <p className="sku" data-testid="product-sku">
        {product.category} · {product.sku}
      </p>
      <h1 data-testid="product-name">{product.name}</h1>
      {product.imageUrl ? (
        <img
          className="product-image product-image-hero"
          src={product.imageUrl}
          alt={product.name}
          data-testid="product-image"
        />
      ) : null}
      <p className="lede" data-testid="product-description">
        {product.description}
      </p>
      <div className="panel stack" style={{ maxWidth: 420 }} data-testid="product-panel">
        <strong className="price" data-testid="product-price">
          {money(product.priceCents)}
        </strong>
        <span data-testid="product-stock">
          {product.available} available · {product.onHand} on hand · {product.reserved} reserved
        </span>
        <form className="actions" onSubmit={add} data-testid="product-add-form">
          <label>
            Quantity
            <input
              data-testid="product-quantity"
              type="number"
              min={1}
              max={product.available}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
            />
          </label>
          <button type="submit" data-testid="product-add" disabled={product.available < 1}>
            Add to cart
          </button>
        </form>
        {canUpload ? (
          <form className="stack" onSubmit={replaceImage} data-testid="product-image-upload">
            <label>
              Replace image
              <input data-testid="product-image-file" name="image" type="file" accept="image/*" />
            </label>
            <button type="submit" data-testid="product-image-submit">
              Upload
            </button>
          </form>
        ) : null}
        {uploadMessage ? <p data-testid="product-image-message">{uploadMessage}</p> : null}
        <button
          type="button"
          data-testid={wishlisted ? "product-wishlist-remove" : "product-wishlist-add"}
          onClick={() => void toggleWishlist()}
        >
          {wishlisted ? "Remove from wishlist" : "Save to wishlist"}
        </button>
        {wishlistMsg ? <p data-testid="product-wishlist-message">{wishlistMsg}</p> : null}
        {product.available < 1 ? (
          <button
            type="button"
            data-testid="product-notify"
            onClick={() => {
              setAlertMessage("");
              void api("/api/stock-alerts", { method: "POST", body: JSON.stringify({ sku }) })
                .then(() => setAlertMessage("We'll notify you when it's back."))
                .catch((err: Error) => setError(err.message));
            }}
          >
            Notify me
          </button>
        ) : null}
        {alertMessage ? <p data-testid="product-notify-message">{alertMessage}</p> : null}
        <section data-testid="product-reviews">
          <strong data-testid="product-review-average">
            {reviewCount === 0 || reviewAverage === null
              ? "No reviews yet"
              : `${reviewAverage.toFixed(1)} average · ${reviewCount} review${reviewCount === 1 ? "" : "s"}`}
          </strong>
          {reviews.length === 0 ? (
            <p data-testid="product-reviews-empty">No reviews yet.</p>
          ) : (
            <ul className="stack">
              {reviews.map((review) => (
                <li key={review.id} data-testid={`product-review-${review.id}`}>
                  <div>
                    {review.rating} / 5 · {review.author}
                    {review.hidden ? " · hidden" : ""}
                  </div>
                  <div>{review.body}</div>
                  {canUpload && !review.hidden ? (
                    <button
                      type="button"
                      data-testid={`product-review-hide-${review.id}`}
                      onClick={() => {
                        void api(`/api/reviews/${review.id}/hide`, { method: "POST" }).then(
                          loadReviews,
                        );
                      }}
                    >
                      Hide review
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {role === "customer" ? (
            <form
              className="stack"
              data-testid="product-review-form"
              onSubmit={(event) => {
                event.preventDefault();
                setReviewMessage("");
                void api(`/api/products/${sku}/reviews`, {
                  method: "POST",
                  body: JSON.stringify({ rating, body: reviewBody }),
                })
                  .then(() => {
                    setReviewBody("");
                    setReviewMessage("Review posted.");
                    loadReviews();
                  })
                  .catch((err: Error) => setError(err.message));
              }}
            >
              <label>
                Rating
                <input
                  data-testid="product-review-rating"
                  type="number"
                  min={1}
                  max={5}
                  value={rating}
                  onChange={(event) => setRating(Number(event.target.value))}
                />
              </label>
              <label>
                Review
                <textarea
                  data-testid="product-review-body"
                  value={reviewBody}
                  onChange={(event) => setReviewBody(event.target.value)}
                />
              </label>
              <button type="submit" data-testid="product-review-submit">
                Post review
              </button>
            </form>
          ) : null}
          {reviewMessage ? <p data-testid="product-review-message">{reviewMessage}</p> : null}
        </section>
        {error ? (
          <p className="error" data-testid="product-error">
            {error}
          </p>
        ) : null}
        <Link to="/" data-testid="product-back">
          Back to shop
        </Link>
      </div>
    </>
  );
}
