# Marlow Postman

Import in the Postman app: **Import → Upload files** (not paste, not “from link”), then select both:

- `postman/Marlow.API.postman_collection.json`
- `postman/Marlow.local.postman_environment.json`

Activate the **Marlow local** environment in the top-right picker after import.

Default `baseUrl` is `http://127.0.0.1:4000` (API directly). Use `http://localhost:5173` if you want the Vite shop proxy and the same cookie origin as browser tests.

Run with the app up (`npm run dev`). Seed password is `datalab`.

## Folders

| Folder                      | Covers                                                       |
| --------------------------- | ------------------------------------------------------------ |
| Session                     | Login / logout / session                                     |
| Catalog                     | Products                                                     |
| Cart and orders             | Cart, checkout, order detail                                 |
| Customers locations careers | Customers, stores, careers                                   |
| Commerce features           | Sale, wishlist, gift message, receipt (self-contained login) |

Folder order matters for cookie session: login first, then catalog/cart/orders. Collection tests assert status codes and JSON Schema shapes aligned with `server/openapi.json`.

## Newman

With the API up:

```bash
npm run postman:newman
```

That runs the full collection against `Marlow.local` (`baseUrl` → `http://127.0.0.1:4000`).
