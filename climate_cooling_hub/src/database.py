"""Database connection, initialization, and helper functions.
Uses Python's standard library `sqlite3`.
"""

import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

# Paths relative to project root
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "data" / "sa_climate.db"
SCHEMA_PATH = PROJECT_ROOT / "sql" / "01_schema.sql"
SEED_PATH = PROJECT_ROOT / "sql" / "02_seed_data.sql"


def get_connection() -> sqlite3.Connection:
    """Create and return a database connection with foreign keys enabled."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.row_factory = sqlite3.Row  # Allows accessing columns by name
    return conn


def init_db(force: bool = False) -> None:
    """Initialize database from schema and seed SQL files if not already populated."""
    if DB_PATH.exists() and not force:
        # Check if tables exist
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='locations';")
            if cursor.fetchone():
                return  # Database already initialized

    with get_connection() as conn:
        with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
            conn.executescript(f.read())
        with open(SEED_PATH, "r", encoding="utf-8") as f:
            conn.executescript(f.read())
        conn.commit()


def execute_query(sql: str, params: Optional[Tuple[Any, ...]] = None) -> List[Dict[str, Any]]:
    """Execute a SELECT query and return results as a list of dictionaries."""
    with get_connection() as conn:
        cursor = conn.cursor()
        if params:
            cursor.execute(sql, params)
        else:
            cursor.execute(sql)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def execute_update(sql: str, params: Optional[Tuple[Any, ...]] = None) -> int:
    """Execute an INSERT, UPDATE, or DELETE query and return the last row id."""
    with get_connection() as conn:
        cursor = conn.cursor()
        if params:
            cursor.execute(sql, params)
        else:
            cursor.execute(sql)
        conn.commit()
        return cursor.lastrowid or cursor.rowcount


def run_sql_script(script_path: Path) -> List[Tuple[str, List[Dict[str, Any]]]]:
    """Run an arbitrary SQL script containing multiple statements and return query results."""
    with open(script_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Split statements by semicolon
    statements = [stmt.strip() for stmt in content.split(";") if stmt.strip()]
    results = []

    with get_connection() as conn:
        cursor = conn.cursor()
        for stmt in statements:
            try:
                cursor.execute(stmt)
                if cursor.description:  # It's a SELECT query
                    rows = [dict(r) for r in cursor.fetchall()]
                    results.append((stmt, rows))
                else:
                    results.append((stmt, [{"affected_rows": cursor.rowcount}]))
            except Exception as e:
                results.append((stmt, [{"error": str(e)}]))
        conn.commit()

    return results
