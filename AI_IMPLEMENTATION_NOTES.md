# KEYS Housing - AI update notes

## Changes in this update
- Added a conversational assistant UI to the existing React AI page.
- Added `POST /api/ai/chat` to FastAPI.
- The assistant recognizes supported recommendation, route-help, and comparison-help intents.
- Recommendation requests call the existing recommendation endpoint logic and return approved database properties.
- Budget amounts mentioned in a chat request can override the current preference budget for that request.
- Added a clear UI note that the first-phase assistant is intent-based, not an external LLM.
- Documented the current AI behavior in the project README.
- Removed the empty stray `backend/uvicorn` file from the archive.

## Existing functionality retained
- Weighted Compatibility Scoring.
- BFS and UCS route algorithms.
- Existing Route Planner.
- Existing AI preference form and recommendation cards.

## Important limitations
- The chatbot is a deterministic, intent-based first phase. It is not yet an LLM-powered assistant.
- Route questions currently guide the student to the existing Route Planner; the chat endpoint does not invent a route.
- Comparison questions currently ask the student to identify the properties; automatic side-by-side comparison is a future phase.
- Recommendation results require a working SQL Server connection and approved properties in the database.

## Validation performed
- Compiled all backend Python files successfully.
- Ran the existing Python unittest suite: 26 tests passed.
- A production frontend build was not run because `node_modules` is not included in the uploaded archive and dependency installation was not performed.
