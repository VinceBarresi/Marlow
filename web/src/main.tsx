import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// Cypress visits resolve on the load event. These screens are federation remotes,
// so during e2e the entry waits until Vite has loaded every one of them.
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

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
