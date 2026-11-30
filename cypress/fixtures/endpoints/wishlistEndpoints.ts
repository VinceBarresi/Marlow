export const wishlistEndpoints = {
  wishlist: "/api/wishlist",
  items: "/api/wishlist/items",
  item: (sku: string) => `/api/wishlist/items/${encodeURIComponent(sku)}`,
} as const;
