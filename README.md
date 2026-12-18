# Sadi Market Intelligence

A Persian-first market analysis and paper-trading app (Expo / React Native + FastAPI).

## Current repository status

- Work is being done on the `development` branch. The `main` branch is the protected reference.
- The current backend is **demo/sample mode only**. Prices, history, fundamentals, news, Codal items, opportunities, backtests and scenario outputs are synthetic fixtures.
- No live TSETMC, Codal or broker integration is implemented.
- AI output is currently a clearly-labelled placeholder; no LLM request is performed.
- Paper-trading, watchlist, alerts and generated reports are held in process memory and are lost when the backend restarts.
- No real broker order is submitted.

## Backend

From the `backend` directory:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8000
```

Health check: `GET /health`.

## Frontend

From the `frontend` directory:

```bash
yarn install
EXPO_PUBLIC_BACKEND_URL=http://127.0.0.1:8000 npx expo start
```

Set `EXPO_PUBLIC_BACKEND_URL` to the reachable backend base URL when building for a device. On a physical Android phone, `127.0.0.1` points to the phone itself; use the development computer's reachable LAN address or an HTTPS backend. Do not commit secrets or private environment files.

## Safety

Treat all current market outputs as demonstration data only. Do not use them to make investment decisions. Real orders must always be reviewed and placed manually by the user. The demo API has no authentication, uses permissive CORS, and keeps user data in process memory; do not expose it to the public internet or use it for real accounts. Before production, add authentication, authorization, persistent storage, rate limits, restricted CORS, audit logging and provider-backed market data.
