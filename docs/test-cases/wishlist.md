# Wishlist

Customer saves products for later and manages a personal list.

## Preconditions

- Seed customer: `customer@marlow.test` / `datalab`
- Seed staff: `staff@marlow.test` / `datalab`
- Shop has at least one in-stock product

## Cases

### W1 — Empty wishlist

1. Sign in as customer.
2. Open Wishlist from nav (`nav-wishlist`).
3. Expect empty state (`wishlist-empty`).

### W2 — Save from product

1. Open a product page.
2. Tap Save to wishlist (`product-wishlist-add`).
3. Expect confirmation (`product-wishlist-message`).
4. Open Wishlist; expect the SKU listed (`wishlist-item-{sku}`).

### W3 — Remove with confirm

1. On Wishlist with an item present.
2. Tap Remove (`wishlist-remove-{sku}`).
3. Accept the browser confirm.
4. Expect the item gone; empty state if last item.

### W4 — Staff forbidden

1. Sign in as staff.
2. `GET /api/wishlist` returns 403.
3. Nav does not show `nav-wishlist`.
