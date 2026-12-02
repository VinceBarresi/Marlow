# Returns

A customer can request a return on a delivered order. Staff approve it (which refunds the payment) or deny it. Approve and deny are web-only.

## Preconditions

- Customer: `customer@marlow.test` / `datalab`, with a delivered order
- Staff: `staff@marlow.test` / `datalab`

## Cases

### N1 — Request a return

Automation: browser e2e, iOS e2e, Android e2e.

1. Sign in as the customer and open the delivered order.
2. `order-return-form` is visible. It is hidden when the order is not delivered or a return already exists.
3. Enter a reason in `order-return-reason` and submit `order-return-submit`.
4. Expect `order-return-status` to read "Return requested".

### N2 — Staff approves and refunds

Automation: API, browser e2e. Web only.

1. Sign in as staff and open the order from N1.
2. Tap `order-return-approve`.
3. Expect `order-return-status` to read "Return approved".
4. The order's payment has a refund for the charged amount.

### N3 — Staff denies

Automation: API, browser e2e. Web only.

1. On a different delivered order with a requested return, sign in as staff.
2. Tap `order-return-deny`.
3. Expect `order-return-status` to read "Return denied".
4. No refund is created.
