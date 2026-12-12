# Marlow Postman

Two formats live here on purpose:

| Format               | Files                                                                         | Use when                                             |
| -------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| Classic JSON         | `Marlow.API.postman_collection.json`, `Marlow.local.postman_environment.json` | Postman desktop **Import → Upload files**, or Newman |
| Local workspace YAML | `collections/`, `environments/`                                               | Postman extension in Cursor/VS Code (Local View)     |

Seed password is `datalab`. Default `baseUrl` is `http://127.0.0.1:4000` (API directly). Use `http://localhost:5173` for the Vite shop proxy.

## Postman desktop (JSON)

1. **Import → Upload files** (not paste, not “from link”).
2. Select both JSON files above.
3. Activate **Marlow local** in the environment picker.

## Cursor / VS Code Postman extension (YAML)

Open this repo’s `postman/` folder in Postman’s Local View. The **Marlow API** collection and **Marlow local** environment are already under `collections/` and `environments/` — no JSON import step.

Collection variables also include `baseUrl` and seed emails, so requests can run even before an environment is selected.

## Folders

| Folder                      | Covers                                                       |
| --------------------------- | ------------------------------------------------------------ |
| Session                     | Login / logout / session                                     |
| Catalog                     | Products                                                     |
| Cart and orders             | Cart, checkout, order detail                                 |
| Customers locations careers | Customers, stores, careers                                   |
| Commerce features           | Sale, wishlist, gift message, receipt (self-contained login) |
| LangSmith datasets          | Create the `marlow assistant` dataset and its three examples |

The LangSmith folder calls `https://api.smith.langchain.com`. Put your personal access token in the environment variable `langsmithApiKey`. Leave that empty and every request in the folder skips, so `npm run postman:newman` still only needs the shop API. Run the folder from top to bottom: find the dataset, create it when it is missing, list examples, then add any example whose question is not already stored.

Folder order matters for cookie session: login first, then catalog/cart/orders. Collection tests assert status codes and JSON Schema shapes aligned with `server/openapi.json`.

## Newman

With the API up:

```bash
npm run postman:newman
```

That runs the JSON collection against `Marlow.local` (`baseUrl` → `http://127.0.0.1:4000`).
