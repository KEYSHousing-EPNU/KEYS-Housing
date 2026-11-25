# KEYS-Housing
Smart student housing platform for **East Port Said National University** (جامعة شرق بورسعيد الأهلية).

Areas covered: Port Said (Al-Sharq and Al-Arab districts), Romana, Balouza, Al-Shohada and Qantara.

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

| Role | Sees | Can do |
|---|---|---|
| Guest | Home, Explore, AI Assistant, details | browse, log in / sign up |
| **Student** | + Favorites, My requests | contact owners, see own requests |
| **Owner** | My dashboard | add listings (start as *Pending*), see requests on own listings |
| **Admin** | Admin panel | approve / reject listings, enable / disable users, view all requests |

Admins cannot sign up from the website. Create one on the server:

```bash
cd backend
python create_admin.py --email admin@keys.com --name "KEYS Admin"
# if SQL Server rejects the role: add --fix-constraint
```
Every role is checked again on the server for each request (`app/security.py: require_role`).


- Register as **Student** or **Owner**, then log in. The login token is kept in the browser.
- Only **students** can send contact requests to owners (the server uses the
  logged-in account, so a student id can't be forged).
- Only **approved** properties are shown publicly.

## Route planner
The AI Assistant page has a route planner (BFS / Uniform Cost Search) from each
housing area to East Port Said National University, backed by
`GET /api/routes/locations` and
`GET /api/routes?from=area-romana&to=uni-epnu&method=bfs|ucs-cost|ucs-time`.

It uses approximate, student-reported fares and travel times
(`backend/app/algorithms/graph.py`): Port Said 105 EGP / ~105 min by university
bus, Romana 15 / ~8 min, Al-Shohada 10 / ~5 min, Balouza 15 / ~10 min,
Qantara Sharq 30 / ~75 min. Edit `EDGES` in that file when prices change.
(`keys-housing-python/` is a separate stand-alone demo with its own sample data.)

## AI Assistant

The AI page combines the existing weighted property recommendation flow and
route planner with a first-phase conversational assistant.

- `POST /api/ai/recommendations` ranks approved properties using the existing
  weighted compatibility scoring algorithm.
- `POST /api/ai/chat` detects supported intents and can return real approved
  property recommendations using the same recommendation engine.
- Route questions direct students to the existing Route Planner, which uses
  BFS for the fewest transitions and UCS for lowest cost or travel time.

The current chat assistant is intent-based and rule-driven. It is **not** an
LLM-powered chatbot and does not call an external AI provider. Its answers and
property cards are based on supported intents and database results. An LLM
integration can be added later using a secured server-side API key if desired.


## View the website on your phone
The phone and the computer must be on the same Wi-Fi.

1. Start the backend as usual (`uvicorn main:app --reload` in `backend`).
2. In `frontend-react` run `npm run dev:phone` instead of `npm run dev`.
3. Vite prints a **Network** address, for example `http://192.168.1.20:5173`.
   (If it does not, run `ipconfig` and use the *IPv4 Address* of your Wi-Fi.)
4. Open that address in the phone's browser.

No backend change is needed: the Vite proxy forwards `/api` and `/uploads` from
the computer. If the page does not open, allow Node.js through Windows Firewall
on *Private* networks.

## Database notes
- If a second account cannot register without a phone number
  (`Violation of UNIQUE KEY ... duplicate key value is (<NULL>)`), run
  `backend/database/fix_users_unique_nulls.sql` in SQL Server Management Studio
  (it explains each step; it only prints the commands until you enable `EXEC`).
- Disabling a user in the Admin panel takes effect immediately: the server
  checks the account on every request, not only when the token is created.

## Troubleshooting
| Message | Meaning / fix |
|---|---|
| `Could not import module "main"` | Run `uvicorn` from inside the `backend` folder. |
| `Error Locating Server/Instance Specified` | `KEYS_DB_SERVER` in `backend/.env` is not your SQL Server name. |
| `/api/health` says `Database connection failed` | Same as above, or SQL Server is not running. |
| `Unable to connect to the server` (website) | The backend is not running. |
| `The service is temporarily unavailable` | The database is unreachable right now. |

## Add the university areas to the database
Run `backend/database/seed_locations.sql` in SQL Server Management Studio
(select your KEYS database first). It adds Port Said (Al-Sharq, Al-Arab), Romana,
Qantara, Balouza and Al-Shohada to the `Locations` table, so owners can pick them
when adding a property. It is safe to run twice.
