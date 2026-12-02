export const stockAlertEndpoints = {
  alerts: "/api/stock-alerts",
  notifications: "/api/notifications",
  product: (sku: string) => `/api/products/${encodeURIComponent(sku)}`,
  receive: (sku: string) => `/api/inventory/${encodeURIComponent(sku)}/receive`,
  cartItems: "/api/cart/items",
  checkout: "/api/checkout",
} as const;
