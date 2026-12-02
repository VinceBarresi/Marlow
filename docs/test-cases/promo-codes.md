# Promo codes

Checkout accepts an optional code. Seeded codes live in `010_shop_features.sql`.

| Code        | Effect                                   |
| ----------- | ---------------------------------------- |
| `WELCOME10` | 10% off                                  |
| `SAVE5`     | $5 off when the subtotal is at least $20 |
| `EXPIRED`   | Rejected (expired 2020-01-01)            |
| `STAFF20`   | 20% off, staff only                      |
| `ONCE`      | Already fully redeemed                   |

## Preconditions

- Customer: `customer@marlow.test` / `datalab`
- Staff: `staff@marlow.test` / `datalab`
- Customer has a cart whose subtotal is at least $20

## Cases

### P1 — WELCOME10 discounts the order

Automation: browser e2e, iOS e2e, Android e2e.

1. Sign in as the customer and open Checkout.
2. Enter `WELCOME10` in `checkout-promo`.
3. Place the order.
4. On the web order page, `order-breakdown` includes `WELCOME10` and a discount.
5. On iOS and Android, `order-promo` shows that discount.

### P2 — SAVE5 below the minimum

Automation: API.

1. As the customer, check out a cart under $20 with code `SAVE5`.
2. Expect the checkout to be rejected and no order created.

### P3 — Expired and exhausted codes

Automation: API.

1. As the customer, check out with `EXPIRED`.
2. Expect rejection.
3. Repeat with `ONCE`.
4. Expect rejection. The code's redemption count is already at its maximum.

### P4 — Staff-only code

Automation: API.

1. As the customer, check out with `STAFF20`.
2. Expect rejection.
3. As staff, the same code is accepted.
