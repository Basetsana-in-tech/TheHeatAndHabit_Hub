"""Web Scraping & Data Ingestion Service.
Demonstrates how to fetch, parse, clean, and insert web data into SQLite.

Architecture of a Python Web Scraper:
1. HTTP Request (fetch HTML or JSON)
2. Parse (extract tags, text, tables)
3. Clean & Validate (type conversions, strip units like '°C' or '%')
4. Compute Derived Fields (e.g. Heat Index)
5. Load (SQL INSERT into database)
"""

import json
import re
from html.parser import HTMLParser
from typing import Any, Dict, List, Optional, Tuple
from urllib.request import Request, urlopen

from src.database import execute_query, execute_update
from src.weather_service import calculate_heat_index, determine_alert_level


class SimpleWeatherHTMLParser(HTMLParser):
    """Educational HTML Parser using Python's standard library `html.parser`.
    Zero external packages required!
    Extracts tabular or container data from weather forecast pages.
    """

    def __init__(self):
        super().__init__()
        self.in_cell = False
        self.current_tag = None
        self.current_data = []
        self.rows = []
        self.current_row = []

    def handle_starttag(self, tag, attrs):
        self.current_tag = tag
        if tag in ("td", "th", "div", "span"):
            self.in_cell = True

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.in_cell:
            text = " ".join(self.current_data).strip()
            self.current_row.append(text)
            self.current_data = []
            self.in_cell = False
        elif tag == "tr":
            if self.current_row:
                self.rows.append(self.current_row)
            self.current_row = []

    def handle_data(self, data):
        cleaned = data.strip()
        if cleaned and self.in_cell:
            self.current_data.append(cleaned)


def clean_temperature_string(raw_temp: str) -> Optional[float]:
    """Clean strings like '36.5°C', ' 34 C ', '40' into float 36.5."""
    match = re.search(r"[-+]?\d*\.?\d+", raw_temp)
    if match:
        try:
            return float(match.group(0))
        except ValueError:
            return None
    return None


def clean_humidity_string(raw_humidity: str) -> Optional[float]:
    """Clean strings like '75%', ' 60 pct ' into float 75.0."""
    match = re.search(r"\d+", raw_humidity)
    if match:
        try:
            val = float(match.group(0))
            return min(100.0, max(0.0, val))
        except ValueError:
            return None
    return None


def scrape_mock_html_page(html_content: str) -> List[Dict[str, Any]]:
    """Parse HTML content containing weather observations."""
    parser = SimpleWeatherHTMLParser()
    parser.feed(html_content)
    parsed_records = []

    for row in parser.rows:
        if len(row) >= 3:
            # Expecting: [Town, Temperature, Humidity, Condition]
            town = row[0].strip()
            temp = clean_temperature_string(row[1])
            humidity = clean_humidity_string(row[2])
            condition = row[3].strip() if len(row) > 3 else "Sunny"

            if town and temp is not None and humidity is not None:
                parsed_records.append({
                    "town": town,
                    "temperature_c": temp,
                    "humidity_pct": humidity,
                    "condition": condition,
                })

    return parsed_records


def ingest_scraped_reading(
    town_name: str,
    temp_c: float,
    humidity_pct: float,
    condition: str = "Clear",
    uv_index: float = 8.0,
    wind_kmh: float = 12.0,
) -> Tuple[bool, str]:
    """Validate, compute heat index, and insert scraped data into SQLite."""
    # Step 1: Match town_name to existing location_id
    loc_sql = "SELECT location_id, name FROM locations WHERE LOWER(name) LIKE LOWER(?);"
    locs = execute_query(loc_sql, (f"%{town_name}%",))

    if not locs:
        return False, f"Location '{town_name}' not found in locations table. Register town first."

    location_id = locs[0]["location_id"]
    matched_name = locs[0]["name"]

    # Step 2: Calculate derived metrics (Heat Index and Alert Level)
    heat_index = calculate_heat_index(temp_c, humidity_pct)
    alert = determine_alert_level(heat_index)

    # Step 3: Insert into weather_readings table
    insert_sql = """
    INSERT INTO weather_readings (
        location_id, recorded_at, temperature_c, humidity_pct,
        heat_index_c, uv_index, wind_speed_kmh, condition, alert_level
    ) VALUES (?, datetime('now', 'localtime'), ?, ?, ?, ?, ?, ?, ?);
    """
    row_id = execute_update(
        insert_sql,
        (location_id, temp_c, humidity_pct, heat_index, uv_index, wind_kmh, condition, alert),
    )

    return True, f"Ingested reading for {matched_name} (ID: {row_id}): {temp_c}°C, HI: {heat_index}°C [{alert}]"


# Educational Sample HTML for testing the scraper locally
SAMPLE_SA_WEATHER_HTML = """
<!DOCTYPE html>
<html>
<head><title>South Africa Regional Weather Bulletin</title></head>
<body>
    <h1>Regional Observations</h1>
    <table class="weather-table" border="1">
        <tr>
            <th>Town</th>
            <th>Temperature</th>
            <th>Humidity</th>
            <th>Condition</th>
        </tr>
        <tr>
            <td>Upington</td>
            <td>42.5°C</td>
            <td>16%</td>
            <td>Extreme Scorching Sun</td>
        </tr>
        <tr>
            <td>Musina</td>
            <td>40.1°C</td>
            <td>34%</td>
            <td>Severe Heatwave</td>
        </tr>
        <tr>
            <td>Durban Central</td>
            <td>34.2°C</td>
            <td>82%</td>
            <td>Oppressive Humid Heat</td>
        </tr>
        <tr>
            <td>Soweto</td>
            <td>34.8°C</td>
            <td>31%</td>
            <td>Highveld Heat</td>
        </tr>
    </table>
</body>
</html>
"""


def run_sample_scrape_pipeline() -> List[str]:
    """Execute complete educational scraping demonstration:
    1. Parse sample HTML bulletin
    2. Clean raw strings into numeric data
    3. Calculate heat index
    4. Save to database
    """
    records = scrape_mock_html_page(SAMPLE_SA_WEATHER_HTML)
    logs = []
    for r in records:
        success, msg = ingest_scraped_reading(
            town_name=r["town"],
            temp_c=r["temperature_c"],
            humidity_pct=r["humidity_pct"],
            condition=r["condition"],
        )
        logs.append(msg)
    return logs
