# Product reviews

A customer can review a product after buying it. One review per customer per SKU. Staff can hide a review; hidden reviews stay in the staff list and drop out of the customer list.

## Preconditions

- Customer: `customer@marlow.test` / `datalab` (or a runner customer who has purchased the SKU)
- Staff: `staff@marlow.test` / `datalab`
- The customer has a non-cancelled order that includes the SKU

## Cases

### R1 — Post a review after purchase

Automation: browser e2e, mock UI (payload only), iOS e2e, Android e2e.

1. Sign in as the customer and open the product.
2. On the web, set `product-review-rating` to 4 and `product-review-body` to a short note, then submit `product-review-submit`.
3. Expect `product-review-message` "Review posted." and a `product-review-{id}` row.
4. On iOS and Android there is no rating control. Enter `product-review-body` and tap `product-review-submit`. The app posts rating 5.

### R2 — Duplicate review

Automation: API.

1. Post a second review for the same SKU as the same customer.
2. Expect HTTP 409.
3. On the web, `product-error` shows the rejection.

### R3 — Review before purchase

Automation: API.

1. Post a review for a SKU this customer has not bought (including an unknown SKU).
2. Expect HTTP 403, "You can review a product after you buy it."
3. A rating outside 1–5 (for example 9) is HTTP 400 and is checked before the purchase rule.

### R4 — Staff hides a review

Automation: API, browser e2e. Web only. Native apps have no hide control.

1. Sign in as staff and open the product.
2. The review row is `product-review-{id}` and includes "hidden" when it is hidden.
3. Tap `product-review-hide-{id}`.
4. Sign in as the customer again. That review id is absent from `product-reviews`.
