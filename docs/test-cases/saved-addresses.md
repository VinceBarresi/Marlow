# Saved addresses

A customer keeps ship-to addresses on Account and can pick one at checkout. Choosing a saved address hides the manual street fields. The signed-in user's name is the ship-to name on iOS and Android.

## Preconditions

- Customer: `customer@marlow.test` / `datalab`
- Customer has a cart

## Cases

### D1 — Save an address

Automation: browser e2e, iOS e2e, Android e2e.

1. Sign in as the customer and open Account.
2. With no addresses, expect `account-addresses-empty`.
3. On the web, fill `account-address-name`, `account-address-line1`, `account-address-city`, `account-address-region`, and `account-address-postal`.
4. On iOS and Android, fill `account-address-line1`, `account-address-city`, `account-address-region`, and `account-address-postal`. There is no name field.
5. Submit `account-address-save`.
6. Expect a row `account-address-{id}` and no empty state.

### D2 — Default and delete

Automation: browser e2e, iOS e2e, Android e2e.

1. With two saved addresses, tap `account-address-default-{id}` on the second.
2. That address is the default.
3. Tap `account-address-delete-{id}` on one address.
4. That row is gone. Deleting the last address shows `account-addresses-empty`.

### D3 — Checkout uses the saved address

Automation: browser e2e, iOS e2e, Android e2e.

1. Open Checkout with at least one saved address.
2. On the web and iOS, `checkout-saved-address` lists the saved addresses and defaults to the default (or the first).
3. On Android, the selected option is `checkout-saved-address-{id}`. `checkout-saved-address-new` clears the selection.
4. While an address is selected, `checkout-address`, `checkout-city`, `checkout-state` / `checkout-region`, and `checkout-postal` are hidden.
5. Place the order. The shipment uses the saved address, not a newly typed one.
