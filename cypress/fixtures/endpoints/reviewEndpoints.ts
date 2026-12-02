export const reviewEndpoints = {
  products: "/api/products",
  cartItems: "/api/cart/items",
  checkout: "/api/checkout",
  list: (sku: string) => `/api/products/${encodeURIComponent(sku)}/reviews`,
  hide: (id: string) => `/api/reviews/${encodeURIComponent(id)}/hide`,
} as const;
