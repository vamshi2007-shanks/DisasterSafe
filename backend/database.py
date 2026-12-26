
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "disastersafe.db"


def get_db_connection():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    with get_db_connection() as conn:

        # EMERGENCY ALERTS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                severity TEXT NOT NULL,
                affected_area TEXT NOT NULL,
                action TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                category TEXT DEFAULT 'Other',
                source TEXT DEFAULT 'Admin Published',
                verification_status TEXT DEFAULT 'Verified'
            )
        """)

        # Safely update existing alert databases.
        columns = [
            row["name"]
            for row in conn.execute(
                "PRAGMA table_info(alerts)"
            ).fetchall()
        ]

        new_columns = {
            "category": "TEXT DEFAULT 'Other'",
            "source": "TEXT DEFAULT 'Admin Published'",
            "verification_status": "TEXT DEFAULT 'Verified'"
        }

        for column, definition in new_columns.items():
            if column not in columns:
                conn.execute(
                    f"ALTER TABLE alerts ADD COLUMN {column} {definition}"
                )

        # PREPAREDNESS GUIDES
        conn.execute("""
            CREATE TABLE IF NOT EXISTS guides (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                content TEXT NOT NULL
            )
        """)

        # EMERGENCY CONTACTS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS contacts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                category TEXT NOT NULL
            )
        """)

        # SAFE SHELTERS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS shelters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                address TEXT NOT NULL,
                latitude REAL,
                longitude REAL,
                capacity INTEGER,
                verified INTEGER DEFAULT 0
            )
        """)

        # COMMUNITY HAZARD REPORTS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reporter_name TEXT,
                category TEXT NOT NULL,
                location TEXT NOT NULL,
                description TEXT NOT NULL,
                status TEXT DEFAULT 'Pending',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # INITIAL PREPAREDNESS GUIDES
        guide_count = conn.execute(
            "SELECT COUNT(*) FROM guides"
        ).fetchone()[0]

        if guide_count == 0:
            guides = [
                (
                    "Earthquake Safety",
                    "Earthquake",
                    "Drop, Cover and Hold On. Stay away from "
                    "windows. Follow official safety instructions."
                ),
                (
                    "Flood Safety",
                    "Flood",
                    "Move to higher ground. Never walk or drive "
                    "through floodwater."
                ),
                (
                    "Fire Safety",
                    "Fire",
                    "Raise the alarm, evacuate using safe exits, "
                    "avoid lifts and call the fire service."
                ),
                (
                    "Emergency Kit Checklist",
                    "Preparedness",
                    "Keep drinking water, food, first-aid supplies, "
                    "a torch, batteries and essential medicines."
                )
            ]

            conn.executemany("""
                INSERT INTO guides (title, category, content)
                VALUES (?, ?, ?)
            """, guides)

                # ADD TSUNAMI PREPAREDNESS GUIDE IF IT DOES NOT EXIST
        conn.execute("""
            INSERT INTO guides (title, category, content)
            SELECT ?, ?, ?
            WHERE NOT EXISTS (
                SELECT 1 FROM guides WHERE category = 'Tsunami'
            )
        """, (
            "Tsunami Safety",
            "Tsunami",
            "Move inland and to higher ground immediately after "
            "strong or long coastal earthquake shaking. Stay away "
            "from the shore and follow official evacuation warnings. "
            "Do not return until authorities issue an all-clear."
        ))
        # INITIAL EMERGENCY CONTACTS
        contact_count = conn.execute(
            "SELECT COUNT(*) FROM contacts"
        ).fetchone()[0]

        if contact_count == 0:
            contacts = [
                ("National Emergency Number", "112", "Emergency"),
                ("Fire and Rescue", "101", "Fire"),
                ("Ambulance", "108", "Medical"),
                ("Disaster Management", "1070", "Disaster")
            ]

            conn.executemany("""
                INSERT INTO contacts (name, phone, category)
                VALUES (?, ?, ?)
            """, contacts)

    print("DisasterSafe database initialized successfully.")


if __name__ == "__main__":
    init_db()
