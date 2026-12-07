#!/usr/bin/env python3
"""South Africa Climate Resilience & Localized Cooling Spaces Hub
Entry point for the application.

Developed to apply Python, SQL, and database concepts to climate change
adaptation and localized extreme heat resilience in South Africa.
"""

import sys
from pathlib import Path

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.database import init_db
from src.cli import main_menu


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "--reset-db":
        print("[!] Resetting database to original seed state...")
        init_db(force=True)
        print("[OK] Database reset complete.")
        return

    # Ensure database is created and seeded
    init_db(force=False)
    # Start the interactive interface
    main_menu()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nOperation cancelled by user. Goodbye!")
        sys.exit(0)
