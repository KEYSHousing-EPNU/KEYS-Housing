# KEYS-Housing
Smart Housing and Real Estate Platform

```
backend/          FastAPI + SQL Server API (login, properties, AI matching)
frontend-react/   React website (the main frontend)
frontend/         older plain-JS version of the site
keys-housing-python/   stand-alone route finder (BFS / UCS) with its own tests
```

## 1. Backend (API)

Requirements: Python 3.10+, SQL Server with the `KEYS_Housing` database, and the
Microsoft ODBC driver for SQL Server.

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

copy .env.example .env            # macOS/Linux: cp .env.example .env
# open .env and set KEYS_JWT_SECRET and KEYS_DB_SERVER

uvicorn main:app --reload
```

The API runs at http://127.0.0.1:8000 (interactive docs at `/docs`).
Check the database link at http://127.0.0.1:8000/api/health.

| Setting | Meaning |
|---|---|
| `KEYS_JWT_SECRET` | Secret that signs login tokens. If missing, a temporary one is used and everyone is logged out on each restart. |
| `KEYS_DB_SERVER` / `KEYS_DB_NAME` | SQL Server name and database. |
| `KEYS_DB_USER` / `KEYS_DB_PASSWORD` | Optional. Leave empty to use Windows authentication. |
| `KEYS_DB_DRIVER` | Optional. By default the newest installed ODBC driver is used. |
| `KEYS_CORS_ORIGINS` | Frontend addresses allowed to call the API. |

## 2. Frontend (React)

```bash
cd frontend-react
npm install
npm run dev
```

Open http://localhost:5173. In development the Vite proxy sends `/api/...`
requests to the backend on port 8000, so start the backend first.
To point at a different API, copy `.env.example` to `.env.local` and set `VITE_API_URL`.

## Accounts and access

- Register as **Student** or **Owner**, then log in. The login token is kept in the browser.
- Only **students** can send contact requests to owners (the server uses the
  logged-in account, so a student id can't be forged).
- Only **approved** properties are shown publicly.

## Route planner
The AI Assistant page has a route planner (BFS / Uniform Cost Search) backed by
`GET /api/routes/locations` and `GET /api/routes?from=apt-0&to=uni-cairo&method=bfs|ucs-cost|ucs-time`.
It currently runs on **sample data** (`backend/app/algorithms/graph.py`), not real
fares or timetables. Replace the nodes/edges there with real data before relying on it.
