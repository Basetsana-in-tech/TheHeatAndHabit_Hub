#!/usr/bin/env python3
"""SQL Exercise Runner for Learnership Practice.
Executes SQL practice scripts against sa_climate.db and prints formatted output.
"""

import sys
from pathlib import Path

# Add project root to path
PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.database import init_db
from src.cli import print_header, print_table
from src.analytics_service import list_sql_practice_files, run_custom_sql


def run_file(file_path: Path):
    print_header(f"Executing: {file_path.name}")
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    statements = [stmt.strip() for stmt in content.split(";") if stmt.strip()]

    for stmt in statements:
        # Extract comment header if present
        lines = stmt.splitlines()
        comments = [l.strip() for l in lines if l.strip().startswith("--")]
        code_lines = [l for l in lines if not l.strip().startswith("--")]
        clean_code = "\n".join(code_lines).strip()

        if not clean_code:
            continue

        if comments:
            print("\n" + "\n".join(comments))
        print("-" * 60)

        ok, cols, rows, msg = run_custom_sql(clean_code)
        if ok:
            if cols:
                print_table(cols, rows[:15])
                if len(rows) > 15:
                    print(f"  ... showing first 15 of {len(rows)} rows")
            print(f"Status: {msg}")
        else:
            print(f"Error: {msg}")


def main():
    init_db(force=False)
    files = list_sql_practice_files()

    if len(sys.argv) > 1:
        arg = sys.argv[1]
        matched = [f for f in files if arg.lower() in f.name.lower()]
        if not matched:
            print(f"No practice file matching '{arg}' found.")
            return
        for f in matched:
            run_file(f)
        return

    print_header("SQL Practice Runner (Learnership Portfolio)")
    print("Available Exercise Scripts:")
    for i, f in enumerate(files, 1):
        print(f"  {i}. {f.name}")
    print(f"  {len(files) + 1}. Run ALL practice exercises")

    choice = input(f"\nSelect an exercise to run [1-{len(files) + 1}]: ").strip()
    if not choice.isdigit():
        return

    idx = int(choice)
    if idx == len(files) + 1:
        for f in files:
            run_file(f)
    elif 1 <= idx <= len(files):
        run_file(files[idx - 1])


if __name__ == "__main__":
    main()
