"""Create (or promote) an Admin account.

There is no public "register as admin" on purpose. Run this once on the server:

    python create_admin.py --email admin@keys.com --name "KEYS Admin"
    (it asks for the password; nothing is stored in the code)

If the Users table has a CHECK constraint that only allows Student/Owner, the
insert fails. Re-run with --fix-constraint to widen that constraint so that
'Admin' is allowed too.
"""
import argparse
import getpass
import re
import sys

from app import database  # noqa: F401  (loads backend/.env)
from app.database import get_connection
from app.security import hash_password, password_too_long


def fix_role_constraint(cursor):
    cursor.execute("""
        SELECT cc.name, cc.definition
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID('Users')
    """)
    for row in cursor.fetchall():
        if re.search(r"\bRole\b", row.definition, re.I) and "Admin" not in row.definition:
            print(f"Replacing constraint {row.name}: {row.definition}")
            cursor.execute(f"ALTER TABLE Users DROP CONSTRAINT [{row.name}]")
            cursor.execute(
                "ALTER TABLE Users ADD CONSTRAINT CK_Users_Role "
                "CHECK (Role IN ('Student', 'Owner', 'Admin'))"
            )
            return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--email", required=True)
    ap.add_argument("--name", default="KEYS Admin")
    ap.add_argument("--fix-constraint", action="store_true")
    args = ap.parse_args()

    email = args.email.strip().lower()
    password = getpass.getpass("Admin password (min 8 characters): ")
    if len(password) < 8 or password_too_long(password):
        sys.exit("Password must be 8+ characters and at most 72 bytes.")
    if getpass.getpass("Repeat password: ") != password:
        sys.exit("Passwords do not match.")

    conn = get_connection()
    try:
        cursor = conn.cursor()

        if args.fix_constraint:
            fix_role_constraint(cursor)

        cursor.execute("SELECT UserID FROM Users WHERE Email = ?", (email,))
        existing = cursor.fetchone()

        if existing:
            cursor.execute(
                "UPDATE Users SET Role = 'Admin', PasswordHash = ?, IsActive = 1 "
                "WHERE UserID = ?",
                (hash_password(password), existing.UserID),
            )
            print(f"Existing account {email} is now an Admin.")
        else:
            cursor.execute(
                "INSERT INTO Users (FullName, Email, PasswordHash, Role, IsActive) "
                "VALUES (?, ?, ?, 'Admin', 1)",
                (args.name.strip(), email, hash_password(password)),
            )
            print(f"Admin account {email} created.")

        conn.commit()
    except Exception as error:
        conn.rollback()
        sys.exit(f"Failed: {error}\nIf this mentions a CHECK constraint, re-run with --fix-constraint.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
