# Marlow concierge

Self-hosted [LangGraph Agent Server](https://docs.langchain.com/langsmith/deploy-standalone-server). The server runs here. It stores threads in the shop Postgres database `langgraph` and uses Redis database 1. It does not use the LangSmith control plane.

The concierge calls a local [Ollama](https://ollama.com) model (`llama3.2` unless `OLLAMA_MODEL` is set).

## Dev server

No Docker image and no license key. Checkpoints stay in a local directory.

```bash
npm run langchain:dev
```

The API is at [http://127.0.0.1:2024](http://127.0.0.1:2024). `GET /ok` returns `{"ok":true}`.

## Standalone server

Builds the Agent Server image and runs it next to the shop Postgres and Redis.

```bash
npm run langchain:up
```

The API is at [http://127.0.0.1:8123](http://127.0.0.1:8123). The image checks `LANGGRAPH_CLOUD_LICENSE_KEY` once when it starts. Set that in the environment before `langchain:up` if the container exits asking for a license.

From inside the container, Ollama on the host is `http://host.docker.internal:11434`.
