# Gift message + receipt download

Checkout accepts an optional gift message; order detail shows it and offers a receipt download.

## Preconditions

- Customer signed in with a cart item
- Payments sandbox available

## Cases

### G1 — Gift message on checkout

1. Open Checkout.
2. Enter text in `gift-message` (max 200).
3. Place order successfully.
4. On order detail, expect `order-gift-message` with the same text.

### G2 — Download receipt

1. On order detail, click `order-download-receipt`.
2. Browser downloads `receipt-{number}.txt`.
3. File mentions Marlow and the gift message when present.
