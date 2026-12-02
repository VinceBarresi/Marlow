# Back-in-stock alerts

A customer can ask to be notified when an out-of-stock product is received. Staff receiving inventory notifies everyone waiting, and only when available stock was zero before the receive.

## Preconditions

- Customer: `customer@marlow.test` / `datalab`
- Staff: `staff@marlow.test` / `datalab`
- A SKU whose available quantity (`on_hand - reserved`) is 0

Use a SKU that other suites are not receiving at the same time.

## Cases

### K1 — Ask to be notified

Automation: browser e2e, iOS e2e, Android e2e.

1. Sign in as the customer and open the out-of-stock product.
2. `product-notify` is visible. In-stock products do not show it.
3. Tap Notify me.
4. Expect `product-notify-message`: "We'll notify you when it's back."

### K2 — Staff receive notifies the customer

Automation: API, browser e2e.

1. With the alert from K1 in place, sign in as staff and open Inventory.
2. Submit `inventory-receive-form` for that SKU with `inventory-receive-qty` of 1.
3. Expect `inventory-receive-message` to mention that someone was notified.
4. Sign in as the customer and open Account.
5. Expect a notice row `account-notice-{id}` for that SKU.

### K3 — Receive when stock was already available

Automation: API.

1. Receive more quantity for a SKU that already had available stock and a waiting alert.
2. Expect `notified` of 0. Waiting alerts stay waiting.
