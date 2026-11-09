"""Entry point: run with `uvicorn main:app --reload` from the backend folder.

The application itself lives in app/main.py so that both
`uvicorn main:app` and `uvicorn app.main:app` start the same API.
"""
from app.main import app  # noqa: F401
