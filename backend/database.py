
import os
import sqlite3

DATABASE_PATH = os.getenv(
    "DATABASE_PATH",
    os.path.join(os.path.dirname(__file__), "instance", "clearance.db")
)


def get_db_connection():
    os.makedirs(os.path.dirname(DATABASE_PATH), exist_ok=True)

    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db_connection()

    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS clearance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nama TEXT NOT NULL,
                nim TEXT NOT NULL UNIQUE,
                keperluan TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Menunggu Verifikasi'
            )
        """)

        columns = [
            row["name"]
            for row in conn.execute("PRAGMA table_info(clearance)").fetchall()
        ]

        if "study_program" not in columns:
            conn.execute(
                "ALTER TABLE clearance ADD COLUMN study_program TEXT"
            )

        if "laboratory" not in columns:
            conn.execute(
                "ALTER TABLE clearance ADD COLUMN laboratory TEXT"
            )

        conn.commit()

    finally:
        conn.close()
