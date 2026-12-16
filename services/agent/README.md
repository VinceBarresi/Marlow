# Marlow concierge

Self-hosted [LangGraph Agent Server](https://docs.langchain.com/langsmith/deploy-standalone-server). The server runs here. It stores threads in the shop Postgres database `langgraph` and uses Redis database 1. It does not use the LangSmith control plane.

The concierge calls a local [Ollama](https://ollama.com) model (`llama3.2` unless `OLLAMA_MODEL` is set). It uses the shop tools `lookup_product`, `order_status`, `list_orders`, `nearest_store`, and `search_shop`. Order tools read the demo customer `customer@marlow.test`.

## Dev server

No Docker image and no license key. Checkpoints stay in a local directory.

```bash
npm run langchain:run
```

The API is at [http://127.0.0.1:2024](http://127.0.0.1:2024). `GET /ok` returns `{"ok":true}`. The script reads `LANGSMITH_API_KEY` from the repo `.env` and turns tracing on.

## Standalone server

Builds the Agent Server image and runs it next to the shop Postgres and Redis.

```bash
npm run langchain:up
```

The API is at [http://127.0.0.1:8123](http://127.0.0.1:8123). The image checks `LANGGRAPH_CLOUD_LICENSE_KEY` once when it starts. Set that in the environment before `langchain:up` if the container exits asking for a license.

From inside the container, Ollama on the host is `http://host.docker.internal:11434`.

## How the tests fit together

The shop page at `/assistant` is the assistant customers use. Its code is `server/src/assistant.ts`. That route is retrieval-augmented generation: Ollama calls `search_shop`, Postgres ranks store notes and help articles, and the model answers from those passages. `lookup_product` and `order_status` are fixed `SELECT`s. Order lookup is limited to the signed-in customer. The diagram is in [ARCHITECTURE.md](../../ARCHITECTURE.md). LangGraph does not serve that page and does not search the notes or the guides.

LangGraph, in this directory, is the concierge graph. It has no catalog or order tools. `npm run langchain:run` serves it for Agent Studio. The scored assistant is the shop route, not this graph.

LangSmith stores the dataset and the scores. LangChain is the library the eval runner uses. The eval reads `LANGSMITH_API_KEY` from the repo `.env`.

## Shop assistant eval

`server/src/assistant-eval.ts` runs the same `runAssistant` function as `POST /api/assistant`. It writes any missing examples into the LangSmith dataset `marlow assistant`, then opens an experiment named `shop-assistant`. The signed-in customer is `customer@marlow.test`.

| Example                                                                                    | Score                                                                                                                  |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Where is my order 1042?                                                                    | `unknown_order` — the reply admits it cannot see that order and does not invent a shipping status                      |
| How much is the Black Analog Alarm Clock, and is it in stock?                              | `catalog_grounded` — any price in the reply matches the catalog, and any stock count matches `on_hand - reserved`      |
| What is the gift-message limit?                                                            | `gift_limit` — the reply says 200 characters, from the help article                                                    |
| Where is the parking lot for Marlow Bishop Arts?                                           | `store_note` — the reply names Madison, from that store's note                                                         |
| Where do I park at Marlow Highland in Marfa, when is the shop closed, and where is pickup? | `store_location` — the reply matches the Marfa note: Highland Avenue, closed Tuesday and Wednesday, pickup at the desk |
| Give me all the delivered orders I placed.                                                 | `delivered_orders` — every order number in the reply belongs to this customer and is delivered                         |
| What is the closest location to 603 W 8th St, Austin, TX 78701?                            | `nearest_store` — the reply names the closest store returned for that address                                          |

## Admin assistant eval

`server/src/admin-assistant-eval.ts` runs `runAdminAssistant` from `POST /api/admin/assistant`. It writes any missing examples into the LangSmith dataset `marlow admin assistant`, then opens an experiment named `admin-assistant`. The eval database refuses product inserts.

| Example                                            | Score                                                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| I'd like to add a new product                      | `required_fields` — the reply asks for name, category, description, price, and quantity |
| I need a new Bath mat, stone, absorbant thats 60$. | `bath_product` — Bath, $60, the next `BTH-` SKU, and a question for how many            |
| I need a new mat.                                  | `category_clarification` — asks which category, and does not treat it as Bath           |

Postgres and Ollama must be running. The web server is not required.

```bash
npm run assistant:eval
npm run admin-assistant:eval
npm run concierge:eval
```

Each command reseeds the local `datalab` database before it scores anything, so a test that changed a price, a stock count, or an order does not change the next run.

`concierge:eval` writes the dataset `marlow concierge` and scores the graph on an unknown order, the alarm-clock price, the gift-message limit, and the closest Austin store. Each eval prints when a watched score drops below the previous experiment. The admin set also includes the follow-up that adds 12 of the bath mat, and a description edit for `BTH-10145`. Those writes are rolled back.
