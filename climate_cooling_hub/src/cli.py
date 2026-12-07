"""Interactive Command Line Interface (CLI) for South Africa Climate Resilience & Cooling Spaces Hub.
Provides formatted views, data filtering, insert wizards, and an interactive SQL sandbox.
"""

import sys
from typing import Any, List, Optional

from src.database import init_db
from src.weather_service import (
    calculate_heat_index,
    determine_alert_level,
    get_all_locations,
    get_latest_weather,
    record_weather_reading,
)
from src.cooling_service import (
    add_cooling_space,
    get_categories,
    get_cooling_spaces,
)
from src.advisory_service import (
    get_action_guidelines,
    get_community_reports,
    get_target_groups,
    submit_community_report,
    update_report_status,
)
from src.export_service import export_all_tables_to_csv, export_complete_dataset
from src.scraper_service import run_sample_scrape_pipeline, scrape_mock_html_page, ingest_scraped_reading, SAMPLE_SA_WEATHER_HTML
from src.analytics_service import (
    get_heat_shelter_deserts,
    get_hottest_locations,
    get_province_climate_summary,
    list_sql_practice_files,
    run_custom_sql,
)


def print_header(title: str) -> None:
    """Print a styled section header."""
    line = "=" * 78
    print(f"\n{line}")
    print(f"  {title.upper()}")
    print(f"{line}")


def print_table(headers: List[str], rows: List[List[Any]]) -> None:
    """Print data in an aligned ASCII table."""
    if not rows:
        print("  (No records found)")
        return

    # Calculate column widths
    str_rows = [[str(item if item is not None else "") for item in row] for row in rows]
    col_widths = [len(h) for h in headers]
    for row in str_rows:
        for i, val in enumerate(row):
            if i < len(col_widths):
                col_widths[i] = max(col_widths[i], len(val))

    # Format string
    row_fmt = " | ".join(f"{{:<{w}}}" for w in col_widths)
    separator = "-+-".join("-" * w for w in col_widths)

    print(row_fmt.format(*headers))
    print(separator)
    for row in str_rows:
        # Pad row if shorter than headers
        padded = row + [""] * (len(headers) - len(row))
        print(row_fmt.format(*padded[:len(headers)]))


def alert_badge(level: str) -> str:
    """Return text indicator for alert levels."""
    symbols = {
        "Extreme Danger": "[!] EXTREME DANGER",
        "High Risk": "[*] HIGH RISK",
        "Caution": "[~] CAUTION",
        "Normal": "[o] NORMAL",
    }
    return symbols.get(level, level)


# -----------------------------------------------------------------------------
# MENU ACTIONS
# -----------------------------------------------------------------------------

def view_localized_weather() -> None:
    """View localized weather board with search and filter."""
    print_header("South Africa Localized Weather & Heat Risk Board")
    print("Filter options:")
    print("  1. View All Locations (Ranked by Heat Index)")
    print("  2. Filter by Province Code (e.g. GP, WC, KZN, NC, LP)")
    print("  3. Filter by Alert Level (Caution, High Risk, Extreme Danger)")
    print("  4. Search by Town / City Name")
    choice = input("\nEnter choice [1-4, Default=1]: ").strip()

    prov = None
    alert = None
    query = None

    if choice == "2":
        prov = input("Enter Province Code (GP/WC/KZN/EC/FS/LP/MP/NW/NC): ").strip().upper()
    elif choice == "3":
        print("Alert levels: 1. Caution  2. High Risk  3. Extreme Danger")
        ac = input("Select [1-3]: ").strip()
        levels = {"1": "Caution", "2": "High Risk", "3": "Extreme Danger"}
        alert = levels.get(ac)
    elif choice == "4":
        query = input("Search town name: ").strip()

    readings = get_latest_weather(province_code=prov, alert_level=alert, search_query=query)
    
    headers = ["Town", "Province", "Temp (°C)", "Humidity", "Heat Index", "Condition", "Alert Level"]
    rows = []
    for r in readings:
        rows.append([
            r["town"],
            f"{r['province']} ({r['province_code']})",
            f"{r['temperature_c']}°C",
            f"{r['humidity_pct']}%",
            f"{r['heat_index_c']}°C",
            r["condition"][:24],
            alert_badge(r["alert_level"]),
        ])
    print()
    print_table(headers, rows)


def view_cooling_spaces() -> None:
    """Search and browse cooling spaces."""
    print_header("Find Cooling Spaces & Community Heat Refuges")
    print("Options:")
    print("  1. Browse All Cooling Spaces")
    print("  2. Search by Town / Name")
    print("  3. Filter by Amenities (Free Entry, Aircon, Drinking Water, Backup Power)")
    choice = input("\nEnter choice [1-3, Default=1]: ").strip()

    search = None
    free_only = False
    aircon_only = False
    water_only = False
    backup_only = False

    if choice == "2":
        search = input("Enter town or shelter name: ").strip()
    elif choice == "3":
        free_only = input("Free Entry only? (y/n): ").strip().lower() == "y"
        aircon_only = input("Air Conditioning required? (y/n): ").strip().lower() == "y"
        water_only = input("Drinking Water point required? (y/n): ").strip().lower() == "y"
        backup_only = input("Backup Generator/Solar required (Loadshedding protection)? (y/n): ").strip().lower() == "y"

    spaces = get_cooling_spaces(
        search_query=search,
        free_only=free_only,
        aircon_only=aircon_only,
        drinking_water_only=water_only,
        backup_power_only=backup_only,
    )

    headers = ["Name", "Town (Prov)", "Category", "Aircon", "Free", "Water", "Backup Pwr", "Capacity", "Hours"]
    rows = []
    for s in spaces:
        rows.append([
            s["space_name"][:28],
            f"{s['location_name']} ({s['province_code']})",
            s["category"][:18],
            "Yes" if s["has_aircon"] else "No",
            "Yes" if s["has_free_entry"] else "No",
            "Yes" if s["has_drinking_water"] else "No",
            "Yes" if s["has_backup_power"] else "No",
            s["capacity"] or "-",
            s["opening_hours"][:20],
        ])
    print()
    print_table(headers, rows)

    # Allow viewing full details
    if spaces:
        sub = input("\nEnter Space ID to view full address & contact (or Enter to return): ").strip()
        if sub.isdigit():
            match = next((s for s in spaces if str(s["space_id"]) == sub), None)
            if match:
                print(f"\n--- Details for: {match['space_name']} ---")
                print(f"Location:     {match['location_name']} ({match['province_name']})")
                print(f"Category:     {match['category']}")
                print(f"Address:      {match['address']}")
                print(f"Hours:        {match['opening_hours']}")
                print(f"Contact:      {match['contact_number'] or 'Not provided'}")
                print(f"Capacity:     {match['capacity']} persons")
                print(f"Aircon:       {'Yes' if match['has_aircon'] else 'No'}")
                print(f"Backup Power: {'Yes (Solar/Gen)' if match['has_backup_power'] else 'No'}")
                print(f"Free Entry:   {'Yes' if match['has_free_entry'] else 'No'}")


def view_climate_actions() -> None:
    """View practical community actions for extreme heat and climate resilience."""
    print_header("Climate Change Adaptation: Heatwave Action Guidelines")
    print("Filter guidelines by:")
    print("  1. Alert Level (Caution, High Risk, Extreme Danger)")
    print("  2. Target Group (Zinc-roof homes, Outdoor Workers, Elderly/Children, Pets)")
    print("  3. View All Guidelines")
    choice = input("\nEnter choice [1-3, Default=3]: ").strip()

    alert = None
    group = None

    if choice == "1":
        print("Levels: 1. Caution  2. High Risk  3. Extreme Danger")
        c = input("Select [1-3]: ").strip()
        alert = {"1": "Caution", "2": "High Risk", "3": "Extreme Danger"}.get(c)
    elif choice == "2":
        groups = get_target_groups()
        print("\nTarget Groups:")
        for i, g in enumerate(groups, 1):
            print(f"  {i}. {g}")
        g_choice = input("Select group number: ").strip()
        if g_choice.isdigit() and 1 <= int(g_choice) <= len(groups):
            group = groups[int(g_choice) - 1]

    actions = get_action_guidelines(alert_level=alert, target_group=group)
    headers = ["Alert", "Target Group", "Category", "Action Title", "Urgency"]
    rows = []
    for a in actions:
        urgency_str = "Critical [3]" if a["urgency_level"] == 3 else ("Important [2]" if a["urgency_level"] == 2 else "Standard [1]")
        rows.append([
            a["alert_level"],
            a["target_group"][:24],
            a["category"],
            a["action_title"],
            urgency_str,
        ])
    print()
    print_table(headers, rows)

    # Detailed descriptions
    print("\nDetailed Action Steps:")
    for a in actions:
        print(f"\n* [{a['alert_level']}] {a['action_title']} ({a['target_group']} - {a['category']})")
        print(f"  --> {a['action_description']}")


def wizard_add_cooling_space() -> None:
    """Interactive wizard to insert a cooling space (SQL INSERT)."""
    print_header("Register a New Cooling Space (SQL INSERT Practice)")
    locations = get_all_locations()
    print("Available Towns / Locations:")
    for l in locations:
        print(f"  [{l['location_id']}] {l['location_name']} ({l['province_code']})")

    loc_id_str = input("\nEnter Location ID: ").strip()
    if not loc_id_str.isdigit():
        print("Invalid Location ID.")
        return
    loc_id = int(loc_id_str)

    name = input("Shelter / Venue Name: ").strip()
    if not name:
        print("Name cannot be empty.")
        return

    categories = get_categories()
    print("\nCategories:")
    for i, c in enumerate(categories, 1):
        print(f"  {i}. {c}")
    cat_idx = input(f"Select Category [1-{len(categories)}]: ").strip()
    category = categories[int(cat_idx) - 1] if cat_idx.isdigit() and 1 <= int(cat_idx) <= len(categories) else "Community Hall"

    address = input("Street Address: ").strip()
    has_aircon = input("Has Air Conditioning? (y/n) [Default=y]: ").strip().lower() != "n"
    has_free = input("Free Entry? (y/n) [Default=y]: ").strip().lower() != "n"
    has_water = input("Drinking Water Available? (y/n) [Default=y]: ").strip().lower() != "n"
    has_wheelchair = input("Wheelchair Accessible? (y/n) [Default=y]: ").strip().lower() != "n"
    has_backup = input("Has Backup Power (Generator/Solar)? (y/n) [Default=n]: ").strip().lower() == "y"
    capacity_str = input("Estimated Capacity (persons) [Default=150]: ").strip()
    capacity = int(capacity_str) if capacity_str.isdigit() else 150
    hours = input("Opening Hours [Default=Mon-Sun 08:00 - 18:00]: ").strip() or "Mon-Sun 08:00 - 18:00"
    contact = input("Contact Phone Number: ").strip() or None

    new_id = add_cooling_space(
        location_id=loc_id,
        name=name,
        category=category,
        address=address,
        has_aircon=has_aircon,
        has_free_entry=has_free,
        has_drinking_water=has_water,
        has_wheelchair_access=has_wheelchair,
        has_backup_power=has_backup,
        capacity=capacity,
        opening_hours=hours,
        contact_number=contact,
    )
    print(f"\n[SUCCESS] New cooling space inserted into database! Space ID: {new_id}")


def wizard_record_weather() -> None:
    """Record a new localized weather reading (SQL INSERT & Heat Index calculation)."""
    print_header("Record Localized Weather Observation")
    locations = get_all_locations()
    for l in locations:
        print(f"  [{l['location_id']}] {l['location_name']} ({l['province_code']})")

    loc_id_str = input("\nEnter Location ID: ").strip()
    if not loc_id_str.isdigit():
        print("Invalid Location ID.")
        return
    loc_id = int(loc_id_str)

    try:
        temp = float(input("Recorded Temperature (°C) [e.g. 36.5]: ").strip())
        humidity = float(input("Relative Humidity (%) [e.g. 35.0]: ").strip())
    except ValueError:
        print("Invalid temperature or humidity value.")
        return

    wind_str = input("Wind Speed (km/h) [Default=12.0]: ").strip()
    wind = float(wind_str) if wind_str else 12.0

    uv_str = input("UV Index [Default=10.0]: ").strip()
    uv = float(uv_str) if uv_str else 10.0

    condition = input("Condition Description [e.g. Scorching Heatwave]: ").strip() or "Heatwave"

    heat_index = calculate_heat_index(temp, humidity)
    alert = determine_alert_level(heat_index)

    print(f"\nCalculated Heat Index: {heat_index}°C")
    print(f"Triggered Alert Level: {alert_badge(alert)}")

    new_id = record_weather_reading(
        location_id=loc_id,
        temperature_c=temp,
        humidity_pct=humidity,
        uv_index=uv,
        wind_speed_kmh=wind,
        condition=condition,
    )
    print(f"\n[SUCCESS] Reading logged successfully! Reading ID: {new_id}")


def view_analytics_and_resilience() -> None:
    """View climate resilience reports and heat shelter deserts."""
    print_header("Climate Resilience Analytics & Gap Analysis")
    print("Reports:")
    print("  1. Province Climate Risk & Cooling Capacity Summary")
    print("  2. Heat Shelter Deserts (High-risk areas lacking shelter)")
    print("  3. Top 5 Hottest Locations Today")
    choice = input("\nSelect report [1-3, Default=1]: ").strip()

    if choice == "2":
        deserts = get_heat_shelter_deserts()
        headers = ["Town", "Province", "Temp", "Heat Index", "Alert", "Shelters", "Capacity", "Status"]
        rows = [
            [
                d["location_name"],
                d["province_code"],
                f"{d['temperature_c']}°C",
                f"{d['heat_index_c']}°C",
                d["alert_level"],
                d["cooling_spaces_count"],
                d["total_capacity"],
                d["resilience_status"],
            ]
            for d in deserts
        ]
        print()
        print_table(headers, rows)
    elif choice == "3":
        hot = get_hottest_locations(5)
        headers = ["Town", "Province", "Temperature", "Humidity", "Heat Index", "Condition", "Alert"]
        rows = [
            [
                h["location_name"],
                h["province_name"],
                f"{h['temperature_c']}°C",
                f"{h['humidity_pct']}%",
                f"{h['heat_index_c']}°C",
                h["condition"],
                alert_badge(h["alert_level"]),
            ]
            for h in hot
        ]
        print()
        print_table(headers, rows)
    else:
        summary = get_province_climate_summary()
        headers = ["Code", "Province", "Climate Zone", "Towns", "Avg Temp", "Peak HI", "Shelters", "Capacity"]
        rows = [
            [
                s["province_code"],
                s["province_name"],
                s["climate_zone"][:20],
                s["total_locations"],
                f"{s['avg_temp_c']}°C" if s["avg_temp_c"] else "-",
                f"{s['peak_heat_index_c']}°C" if s["peak_heat_index_c"] else "-",
                s["cooling_spaces_count"],
                s["total_cooling_capacity"],
            ]
            for s in summary
        ]
        print()
        print_table(headers, rows)


def sql_practice_sandbox() -> None:
    """Interactive SQL Query Console for Learnership Practice."""
    print_header("SQL Practice Playground (Learnership Mode)")
    print("Here you can execute any SQL statement against your South Africa climate database!")
    print("Available tables:")
    print("  - provinces (province_id, name, code, capital, climate_zone)")
    print("  - locations (location_id, name, province_id, settlement_type, vulnerability_rating)")
    print("  - weather_readings (reading_id, location_id, temperature_c, humidity_pct, heat_index_c, alert_level)")
    print("  - cooling_spaces (space_id, location_id, name, category, address, has_aircon, has_free_entry, capacity)")
    print("  - action_guidelines (action_id, alert_level, target_group, category, action_title, urgency_level)")
    print("  - community_reports (report_id, location_id, reporter_name, issue_type, details, status)")
    print("\nOptions:")
    print("  1. Enter custom SQL query")
    print("  2. Run a practice exercise file (from sql_practice/)")

    sub = input("\nSelect [1-2, Default=1]: ").strip()

    if sub == "2":
        files = list_sql_practice_files()
        if not files:
            print("No practice files found in sql_practice/")
            return
        print("\nPractice Files:")
        for i, f in enumerate(files, 1):
            print(f"  {i}. {f.name}")
        f_idx = input(f"Choose file [1-{len(files)}]: ").strip()
        if f_idx.isdigit() and 1 <= int(f_idx) <= len(files):
            target = files[int(f_idx) - 1]
            print(f"\n--- Running: {target.name} ---")
            with open(target, "r", encoding="utf-8") as file_obj:
                queries = [q.strip() for q in file_obj.read().split(";") if q.strip()]
            for q in queries:
                # Skip comments only blocks
                code_lines = [l for l in q.splitlines() if not l.strip().startswith("--")]
                if not "".join(code_lines).strip():
                    continue
                print(f"\nSQL: {q[:120]}...")
                ok, cols, data, msg = run_custom_sql(q)
                if ok and cols:
                    print_table(cols, data[:10])
                    if len(data) > 10:
                        print(f"  ... showing first 10 of {len(data)} rows")
                else:
                    print(f"  {msg}")
    else:
        print("\nEnter your SQL query below (single line, or end with semicolon):")
        query = input("SQL> ").strip()
        if not query:
            return
        ok, cols, data, msg = run_custom_sql(query)
        if ok:
            if cols:
                print()
                print_table(cols, data)
            print(f"\n[OK] {msg}")
        else:
            print(f"\n[ERROR] {msg}")


def community_reports_menu() -> None:
    """View and submit community feedback/reports."""
    print_header("Community Reports & Heat Incident Log")
    print("Options:")
    print("  1. View All Community Reports")
    print("  2. Submit a New Community Incident Report")
    print("  3. Update Report Status (Pending -> Investigating -> Resolved)")
    choice = input("\nEnter choice [1-3, Default=1]: ").strip()

    if choice == "2":
        locations = get_all_locations()
        for l in locations:
            print(f"  [{l['location_id']}] {l['location_name']} ({l['province_code']})")
        loc_str = input("\nEnter Location ID: ").strip()
        if not loc_str.isdigit():
            return
        loc_id = int(loc_str)
        name = input("Your Name: ").strip() or "Community Member"
        print("Issue types: 1. Broken Water Tap  2. Shelter Closed/Full  3. Extreme Heat Alert")
        t_choice = input("Select [1-3]: ").strip()
        types = {"1": "Broken Water Tap", "2": "Cooling Space Closed/Full", "3": "Extreme Heat Alert"}
        itype = types.get(t_choice, "General Feedback")
        details = input("Details / Observation: ").strip()

        new_id = submit_community_report(loc_id, name, itype, details)
        print(f"\n[SUCCESS] Report submitted! Report ID: {new_id}")

    elif choice == "3":
        rep_id_str = input("Enter Report ID to update: ").strip()
        if not rep_id_str.isdigit():
            return
        print("Status: 1. Pending  2. Investigating  3. Resolved")
        st = input("Choose status [1-3]: ").strip()
        status_map = {"1": "Pending", "2": "Investigating", "3": "Resolved"}
        new_status = status_map.get(st, "Investigating")
        update_report_status(int(rep_id_str), new_status)
        print(f"\n[SUCCESS] Report #{rep_id_str} status changed to {new_status}!")

    else:
        reports = get_community_reports()
        headers = ["ID", "Town (Prov)", "Reporter", "Issue Type", "Details", "Status", "Date"]
        rows = [
            [
                r["report_id"],
                f"{r['location_name']} ({r['province_code']})",
                r["reporter_name"],
                r["issue_type"][:20],
                r["details"][:28],
                r["status"],
                r["created_at"][:16],
            ]
            for r in reports
        ]
        print()
        print_table(headers, rows)


def export_data_menu() -> None:
    """Export database tables and analytics to CSV and Excel files."""
    print_header("Export Platform Data (CSV & Excel)")
    print("Export Options:")
    print("  1. Complete Export: All CSVs + Unified Multi-sheet Excel Workbook (.xls)")
    print("  2. Export All Tables to Individual CSVs")
    choice = input("\nSelect export type [1-2, Default=1]: ").strip()

    print("\nProcessing export...")
    if choice == "2":
        res = export_all_tables_to_csv()
        print(f"\n[SUCCESS] Exported {len(res)} tables to CSV:")
        for tbl, p in res.items():
            print(f"  - {tbl}: {p.name}")
    else:
        res = export_complete_dataset()
        print("\n[SUCCESS] Datasets exported successfully!")
        print(f"  📁 Export Folder: {res['export_directory']}")
        print(f"  📊 Excel Workbook: {res['excel_file'].name} (Contains all sheets with color-coded alerts)")
        print("  📄 CSV Files Generated:")
        for k, p in res["csv_files"].items():
            print(f"     * {p.name}")
    print("\nYou can open these files immediately in Microsoft Excel, Google Sheets, or LibreOffice!")


def web_scraper_menu() -> None:
    """Demonstrate web scraping, parsing, data transformation, and SQL ingestion."""
    print_header("Web Scraping & Data Ingestion (Educational Pipeline)")
    print("How Web Scraping works in Python:")
    print("  1. Fetch: Send an HTTP request to retrieve HTML/web content.")
    print("  2. Parse: Scan the HTML elements/tables for towns, temperatures, humidity.")
    print("  3. Clean: Convert strings ('42.5°C' -> 42.5) and validate numbers.")
    print("  4. Calculate: Compute Heat Index and alert thresholds.")
    print("  5. Load: Execute parameterized SQL INSERT into 'weather_readings' table.")
    print("\nOptions:")
    print("  1. Run Educational Scraping Pipeline (Scrape, clean, and insert sample SA bulletin)")
    print("  2. View Raw Sample HTML Bulletin being scraped")
    choice = input("\nSelect option [1-2, Default=1]: ").strip()

    if choice == "2":
        print("\n--- Raw HTML Document ---")
        print(SAMPLE_SA_WEATHER_HTML)
    else:
        print("\nRunning Web Scraping Pipeline...")
        logs = run_sample_scrape_pipeline()
        for log in logs:
            print(f"  -> {log}")
        print("\n[SUCCESS] Scraped data successfully transformed and inserted into SQLite!")


# -----------------------------------------------------------------------------
# MAIN CLI LOOP
# -----------------------------------------------------------------------------

def main_menu() -> None:
    """Main CLI menu loop."""
    init_db()  # Ensure database is created and seeded

    while True:
        print_header("South Africa Climate Resilience & Cooling Spaces Hub")
        print("Learn & Build: Python + SQL + Climate Change Action")
        print("\nMain Menu:")
        print("  1. 🌦️  View Localized Weather in SA (Heat Index & Alerts)")
        print("  2. ❄️  Find Cooling Spaces & Heat Refuges")
        print("  3. 🛡️  Heatwave Action Guidelines (What you can do)")
        print("  4. ➕  Register a New Cooling Space (SQL INSERT)")
        print("  5. 🌡️  Record New Weather Observation (SQL INSERT)")
        print("  6. 📊  Climate Resilience Analytics (Shelter Deserts & Province Summary)")
        print("  7. ✍️  SQL Practice Playground (Execute queries & run exercise files)")
        print("  8. 📢  Community Reports & Incident Log")
        print("  9. 📥  Export Data to CSV & Excel")
        print(" 10. 🕷️  Web Scraping & Ingestion Demo (Learn how scraping works)")
        print(" 11. 🚪  Exit")

        choice = input("\nSelect an option [1-11]: ").strip()

        if choice == "1":
            view_localized_weather()
        elif choice == "2":
            view_cooling_spaces()
        elif choice == "3":
            view_climate_actions()
        elif choice == "4":
            wizard_add_cooling_space()
        elif choice == "5":
            wizard_record_weather()
        elif choice == "6":
            view_analytics_and_resilience()
        elif choice == "7":
            sql_practice_sandbox()
        elif choice == "8":
            community_reports_menu()
        elif choice == "9":
            export_data_menu()
        elif choice == "10":
            web_scraper_menu()
        elif choice == "11" or choice.lower() in ("exit", "quit", "q"):
            print("\nThank you for taking climate action! Stay safe and cool.")
            break
        else:
            print("Invalid option. Please choose between 1 and 11.")

        input("\nPress [Enter] to return to Main Menu...")
