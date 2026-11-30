import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartPage } from "./Cart";
import { Checkout } from "./Checkout";
import { OrderPage } from "./Order";
import { Orders } from "./Orders";
import { Receipt } from "./Receipt";
import { WishlistPage } from "./Wishlist";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <main className="page">
        <Routes>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:number/confirmed" element={<Receipt />} />
          <Route path="/orders/:number" element={<OrderPage />} />
          <Route path="/staff/orders" element={<Orders staff />} />
        </Routes>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
