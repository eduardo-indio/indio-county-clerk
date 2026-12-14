# Indio County Clerk

Internal FastAPI + React (Vite + TypeScript + Tailwind CSS) search application for Texas County Clerk records indexed in **Manticore Search** (`clerk_documents`) with read-only detail hydration from **PostgreSQL** (`texasfile`).

## Features
- **Search modes:** `Match`, `Contains` (`*term*`), `Prefix` (`term*`), `Exact`, and `Fuzzy` across `parties`, `grantors`, `grantees`, `legals`, `remarks`, and `number`.
- **Filters & sorting:** County, document type, filing date range (supports pre-1970 dates via `filed_date_int`), source (`texasfile` / `courthousedirect`), exact instrument #, book/volume/page, and multi-option sorting.
- **Document detail drawer:** Full metadata, grantor/grantee lists, legal descriptions, remarks, and chain-of-title references from PostgreSQL (with automatic fallback to Manticore).
- **Batch name search:** Search up to 100 names in one request (`POST /api/v1/search/batch`).

## Quick Start (Docker Compose on VM)
```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials (optional) and MANTICORE_URL
sudo docker compose up -d --build
```
- UI: `http://127.0.0.1:3001` (via SSH tunnel: `ssh -N -L 127.0.0.1:3001:127.0.0.1:3001 indiovm`)
- API docs: `http://127.0.0.1:8000/docs`

### Connecting to `manticore-search` (from `indio-scrapers`)
`indio-scrapers/docker-compose.yml` publishes `manticore-search` only on `127.0.0.1:9308` (so `host.docker.internal:9308` cannot reach it on Linux). `docker-compose.yml` attaches `backend` directly to the external `indio-scrapers` Docker network (`MANTICORE_NETWORK`, default `indio-scrapers_default`) so `MANTICORE_URL=http://manticore-search:9308` resolves over Docker DNS.

If your `indio-scrapers` stack runs under a different project/network name on the VM, check it with:
```bash
sudo docker network ls | grep default
```
and set `MANTICORE_NETWORK=<network-name>` in `.env`.
