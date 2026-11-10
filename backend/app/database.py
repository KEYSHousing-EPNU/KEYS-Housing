import os

import pyodbc  # type: ignore

# Connection settings come from environment variables (or backend/.env),
# so every teammate can use their own SQL Server without editing code.
SERVER = os.getenv("KEYS_DB_SERVER", "localhost\\SQLEXPRESS")
DATABASE = os.getenv("KEYS_DB_NAME", "KEYS_Housing")
DB_USER = os.getenv("KEYS_DB_USER")
DB_PASSWORD = os.getenv("KEYS_DB_PASSWORD")

_PREFERRED_DRIVERS = (
    "ODBC Driver 18 for SQL Server",
    "ODBC Driver 17 for SQL Server",
    "ODBC Driver 13 for SQL Server",
    "SQL Server Native Client 11.0",
    "SQL Server",
)


def _pick_driver() -> str:
    """Use KEYS_DB_DRIVER if set, otherwise the newest installed driver."""
    forced = os.getenv("KEYS_DB_DRIVER")
    if forced:
        return forced

    installed = pyodbc.drivers()
    for name in _PREFERRED_DRIVERS:
        if name in installed:
            return name

    return _PREFERRED_DRIVERS[1]


def _build_connection_string() -> str:
    parts = [
        f"DRIVER={{{_pick_driver()}}}",
        f"SERVER={SERVER}",
        f"DATABASE={DATABASE}",
        "TrustServerCertificate=yes",
    ]

    if DB_USER:
        parts.append(f"UID={DB_USER}")
        parts.append(f"PWD={DB_PASSWORD or ''}")
    else:
        parts.append("Trusted_Connection=yes")

    return ";".join(parts) + ";"


def get_connection():
    return pyodbc.connect(_build_connection_string(), timeout=5)
