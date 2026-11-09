"""KEYS Housing backend package.

Loads backend/.env (if present) so settings like KEYS_JWT_SECRET and the
database connection are available before any other module reads them.
"""
from dotenv import load_dotenv

load_dotenv()
