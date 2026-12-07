# 🌍 South Africa Climate Resilience & Localized Cooling Spaces Hub

> **A practical learning & impact platform combining Python, Relational SQL, Web Scraping, and Data Exporting to tackle extreme heatwaves and climate change across South Africa.**

---

## 📌 Project Overview & Purpose

In South Africa, climate change is accelerating extreme weather events—particularly severe heatwaves in inland, arid, and dense urban township areas (such as Upington, Musina, Kimberley, Soweto, Umlazi, and Khayelitsha). Uninsulated corrugated iron roofs (zinc shacks) can reach internal temperatures exceeding **48°C - 55°C**, posing fatal risks of heat exhaustion and heatstroke to children, the elderly, and outdoor workers.

This project was built to apply and showcase skills gained from your **learnership**:
1. **Relational Database Design (SQL)**: Clean normalized schema, primary/foreign keys, relational joins, indexes, and aggregation.
2. **Python Programming**: Modular design, database interactions (`sqlite3`), heat index calculation algorithms, and an interactive CLI interface.
3. **Data Localization**: Localizing weather readings and heat alerts across South Africa's 9 provinces.
4. **Data Exporting (CSV & Excel)**: Converting queries and tables into standalone CSVs and formatted multi-sheet Excel workbooks.
5. **Web Scraping & Ingestion**: Educational pipeline demonstrating how web scraping retrieves HTML tables from the web, cleans the data, and loads it into SQLite.
6. **Community Action**: Identifying free public cooling refuges (libraries, civic centers, municipal pools, misting stations) and providing actionable advice.

---

## 📂 Project Directory Structure

```text
climate_cooling_hub/
├── data/
│   └── sa_climate.db             # Local SQLite database (auto-generated)
├── exports/                      # Generated CSV and Excel exports
│   ├── .gitkeep
│   ├── sa_climate_cooling_hub_dataset.xls
│   ├── sa_weather_readings.csv
│   └── sa_cooling_spaces.csv
├── sql/
│   ├── 01_schema.sql             # Table structures, constraints & indexes
│   └── 02_seed_data.sql          # Seed data for 9 provinces, 16 towns, 25 cooling spaces
├── sql_practice/                 # Dedicated learnership SQL exercises
│   ├── 01_filtering_and_sorting.sql
│   ├── 02_aggregates_and_grouping.sql
│   ├── 03_table_joins.sql
│   ├── 04_climate_risk_analytics.sql
│   └── 05_crud_operations.sql
├── src/
│   ├── __init__.py
│   ├── database.py               # SQLite connection & query executor
│   ├── weather_service.py        # Heat index calculations & alert level logic
│   ├── cooling_service.py        # Cooling spaces search & filter logic
│   ├── advisory_service.py       # Heatwave safety guidelines & incident logs
│   ├── analytics_service.py      # Climate risk summaries & custom query executor
│   ├── export_service.py         # CSV and Multi-sheet Excel workbook generator
│   ├── scraper_service.py        # Web scraping, HTML parsing & data ingestion
│   └── cli.py                    # Interactive Command Line Interface
├── venv/                         # Python virtual environment (ignored in git)
├── .gitignore                    # Prevents bloated binary files from entering Git
├── main.py                       # Application entry point
├── run_exercises.py              # Runner for SQL practice exercises
├── run.bat                       # Windows double-click launcher
├── run.ps1                       # PowerShell launcher
└── README.md                     # Documentation & study guide
```

---

## 🚀 How to Run the Platform

### Method 1: One-Click Batch Launcher (Windows)
Double-click `run.bat` in File Explorer, or from PowerShell/Command Prompt:
```powershell
.\run.bat
```

### Method 2: Running with Python Virtual Environment
```powershell
.\venv\Scripts\python.exe main.py
```

### Resetting the Database
To restore sample data back to original:
```powershell
.\venv\Scripts\python.exe main.py --reset-db
```

---

## 🧭 Main Menu Features

1. **🌦️ View Localized Weather in SA**: View temperatures, humidity, calculated Heat Index, and alert levels across South African towns. Filter by province (GP, WC, KZN, etc.) or town name.
2. **❄️ Find Cooling Spaces & Refuges**: Search designated public spaces (air-conditioned libraries, community halls, shaded parks, misting points). Filter by free entry, aircon, drinking water, and loadshedding backup power.
3. **🛡️ Heatwave Action Guidelines**: Step-by-step life-saving advice tailored to zinc-roof homes, outdoor workers, elders, and pets across Caution, High Risk, and Extreme Danger alerts.
4. **➕ Register New Cooling Space**: Interactive wizard that executes an `INSERT` statement into the `cooling_spaces` table.
5. **🌡️ Record New Weather Observation**: Input temperature and humidity; the system automatically calculates the Heat Index and sets the alert level.
6. **📊 Climate Resilience Analytics**: View heat shelter deserts (vulnerable towns lacking cooling shelters) and province-by-province risk summaries.
7. **✍️ SQL Practice Playground**: Type and run live SQL queries or run the pre-built exercise files directly from the terminal!
8. **📢 Community Incident Reports**: Track maintenance issues (e.g., broken taps, closed halls) and update report statuses.
9. **📥 Export Data to CSV & Excel**: Export all tables and views into individual `.csv` files or a unified multi-sheet Excel workbook (`sa_climate_cooling_hub_dataset.xls`).
10. **🕷️ Web Scraping & Ingestion Demo**: Learn how HTML tables are scraped from weather pages, cleaned into numeric data, and ingested into SQLite.

---

## 📥 CSV & Excel Exporting

All platform data can be exported into standard data formats:
- **CSV Format** (`exports/*.csv`): Compatible with Microsoft Excel, Google Sheets, LibreOffice, Pandas, and PowerBI.
- **Unified Multi-Sheet Excel Workbook** (`exports/sa_climate_cooling_hub_dataset.xls`): Includes custom header styles, sheet tabs (`Weather Readings`, `Cooling Refuges`, `Action Guidelines`, `Monitored Locations`, `Community Reports`), and color-coded alert highlights.

To export via Python directly:
```python
from src.export_service import export_complete_dataset
res = export_complete_dataset()
print("Exported to:", res["export_directory"])
```

---

## 🕷️ Web Scraping Architecture (How It Works)

The pipeline in `src/scraper_service.py` demonstrates the standard 5-step web scraping architecture:

```
┌──────────────┐     ┌─────────────┐     ┌───────────────────┐     ┌───────────────┐     ┌───────────────┐
│ 1. HTTP Get  │ ──> │  2. Parse   │ ──> │ 3. Clean & Validate│ ──> │ 4. Calculate  │ ──> │ 5. SQL Load   │
│ (Fetch HTML) │     │ (Find Tags) │     │ ('42°C' -> 42.0)  │     │  (Heat Index) │     │ (INSERT INTO) │
└──────────────┘     └─────────────┘     └───────────────────┘     └───────────────┘     └───────────────┘
```

1. **Fetch**: Retrieves raw web content (HTML or JSON) via HTTP requests.
2. **Parse**: Uses HTML parsing to locate data elements (table rows `<tr>`, cells `<td>`, or CSS classes).
3. **Clean & Validate**: Strips whitespace, removes unit symbols (`°C`, `%`), converts strings to `float`, and validates values.
4. **Calculate Derived Metrics**: Runs the scraped temperature and humidity through the Heat Index formula to determine danger alerts.
5. **Load (SQL INSERT)**: Matches the town to `locations` table and executes a parameterized `INSERT` query into `weather_readings`.

---

## 🗄️ Relational Database Schema

```mermaid
erDiagram
    PROVINCES ||--o{ LOCATIONS : contains
    LOCATIONS ||--o{ WEATHER_READINGS : records
    LOCATIONS ||--o{ COOLING_SPACES : provides
    LOCATIONS ||--o{ COMMUNITY_REPORTS : logs

    PROVINCES {
        int province_id PK
        string name
        string code
        string capital
        string climate_zone
    }

    LOCATIONS {
        int location_id PK
        int province_id FK
        string name
        string settlement_type
        float latitude
        float longitude
        int elevation_m
        string vulnerability_rating
    }

    WEATHER_READINGS {
        int reading_id PK
        int location_id FK
        timestamp recorded_at
        float temperature_c
        float humidity_pct
        float heat_index_c
        float uv_index
        float wind_speed_kmh
        string condition
        string alert_level
    }

    COOLING_SPACES {
        int space_id PK
        int location_id FK
        string name
        string category
        string address
        int has_aircon
        int has_free_entry
        int has_drinking_water
        int has_wheelchair_access
        int has_backup_power
        int capacity
        string opening_hours
        string contact_number
    }

    ACTION_GUIDELINES {
        int action_id PK
        string alert_level
        string target_group
        string category
        string action_title
        string action_description
        int urgency_level
    }

    COMMUNITY_REPORTS {
        int report_id PK
        int location_id FK
        string reporter_name
        string issue_type
        string details
        string status
        timestamp created_at
    }
```

---

## 🐙 Connecting and Pushing to GitHub (Step-by-Step)

Here is a clear guide to understanding and using Git & GitHub for this project:

### 1. Understanding What Git and GitHub Are
- **Git** is a version control tool running locally on your computer. It takes "snapshots" (commits) of your code so you can track changes and never lose work.
- **GitHub** is an online platform that hosts your Git repositories in the cloud. It lets you showcase your projects to employers and collaborate with others.
- **`.gitignore`** tells Git which files *not* to track (e.g. `venv/` which has thousands of system-specific files).

### 2. Step-by-Step Commands to Push to GitHub

Open PowerShell in `d:\Business\Digital_hub\climate_cooling_hub`:

```powershell
cd d:\Business\Digital_hub\climate_cooling_hub

# Step A: Initialize local git repository (creates the hidden .git tracking folder)
git init

# Step B: Check what files Git sees (you will see source code, but NOT venv thanks to .gitignore)
git status

# Step C: Stage all project files for the first snapshot
git add .

# Step D: Commit the snapshot with a descriptive message
git commit -m "feat: initial South Africa climate resilience and cooling spaces platform"

# Step E: Rename default branch to 'main'
git branch -M main

# Step F: Link your local repository to your remote GitHub repository
# (Create a new, empty repository on GitHub first called 'climate-cooling-hub-sa')
git remote add origin https://github.com/Basetsana-in-tech/climate-cooling-hub-sa.git

# Step G: Push your code to GitHub!
git push -u origin main
```
