import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// The load event fires before these federation imports finish. E2e visits wait
// for marlowRemotesReady, which flips only after Vite has evaluated every remote.
if (import.meta.env.VITE_E2E === "1") {
  await Promise.all([
    import("catalog/Shop"),
    import("catalog/Product"),
    import("catalog/Category"),
    import("orders/Cart"),
    import("orders/Checkout"),
    import("orders/Orders"),
    import("orders/Order"),
    import("orders/Receipt"),
    import("orders/Wishlist"),
  ]);
}

window.marlowRemotesReady = true;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
