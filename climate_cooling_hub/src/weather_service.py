"""Weather service: calculates heat indices, assigns alert categories,
and queries localized weather readings in South Africa.
"""

import json
import urllib.request
import urllib.parse
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from src.database import execute_query, execute_update


def calculate_heat_index(temperature_c: float, humidity_pct: float) -> float:
    """Calculate apparent temperature (Heat Index) using NOAA formula in Celsius.
    
    Accounts for air temperature and relative humidity.
    """
    # Convert Celsius to Fahrenheit
    t = (temperature_c * 9.0 / 5.0) + 32.0
    rh = humidity_pct

    # Simple equation first
    hi = 0.5 * (t + 61.0 + ((t - 68.0) * 1.2) + (rh * 0.094))

    # If heat index is 80°F (approx 26.7°C) or higher, use full Rothfusz regression
    if (hi + t) / 2.0 >= 80.0:
        hi = (
            -42.379
            + 2.04901523 * t
            + 10.14333127 * rh
            - 0.22475541 * t * rh
            - 0.00683783 * (t ** 2)
            - 0.05481717 * (rh ** 2)
            + 0.00122874 * (t ** 2) * rh
            + 0.00085282 * t * (rh ** 2)
            - 0.00000199 * (t ** 2) * (rh ** 2)
        )
        # Low humidity adjustment
        if rh < 13.0 and 80.0 <= t <= 112.0:
            adjustment = ((13.0 - rh) / 4.0) * ((17.0 - abs(t - 95.0)) / 17.0) ** 0.5
            hi -= adjustment
        # High humidity adjustment
        elif rh > 85.0 and 80.0 <= t <= 87.0:
            adjustment = ((rh - 85.0) / 10.0) * ((87.0 - t) / 5.0)
            hi += adjustment

    # Convert back to Celsius and round to 1 decimal place
    hi_c = (hi - 32.0) * 5.0 / 9.0
    return round(hi_c, 1)


def determine_alert_level(heat_index_c: float) -> str:
    """Determine the heat risk alert level from calculated heat index."""
    if heat_index_c >= 44.0:
        return "Extreme Danger"
    elif heat_index_c >= 38.0:
        return "High Risk"
    elif heat_index_c >= 32.0:
        return "Caution"
    else:
        return "Normal"


def get_all_locations() -> List[Dict[str, Any]]:
    """Get all monitored locations with province details."""
    sql = """
    SELECT 
        l.location_id,
        l.name AS location_name,
        p.name AS province_name,
        p.code AS province_code,
        l.settlement_type,
        l.vulnerability_rating,
        l.latitude,
        l.longitude,
        l.elevation_m
    FROM locations l
    JOIN provinces p ON l.province_id = p.province_id
    ORDER BY p.name, l.name;
    """
    return execute_query(sql)


def get_latest_weather(
    province_code: Optional[str] = None,
    min_temp: Optional[float] = None,
    alert_level: Optional[str] = None,
    search_query: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Retrieve the latest weather readings, optionally filtered."""
    sql = """
    SELECT 
        w.reading_id,
        l.location_id,
        l.name AS town,
        p.name AS province,
        p.code AS province_code,
        l.settlement_type,
        l.vulnerability_rating,
        w.temperature_c,
        w.humidity_pct,
        w.heat_index_c,
        w.uv_index,
        w.wind_speed_kmh,
        w.condition,
        w.alert_level,
        w.recorded_at
    FROM weather_readings w
    JOIN locations l ON w.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    WHERE w.reading_id IN (
        SELECT MAX(reading_id) 
        FROM weather_readings 
        GROUP BY location_id
    )
    """
    params = []

    if province_code:
        sql += " AND p.code = ?"
        params.append(province_code.upper())

    if min_temp is not None:
        sql += " AND w.temperature_c >= ?"
        params.append(min_temp)

    if alert_level:
        sql += " AND w.alert_level = ?"
        params.append(alert_level)

    if search_query:
        sql += " AND (l.name LIKE ? OR p.name LIKE ?)"
        term = f"%{search_query}%"
        params.extend([term, term])

    sql += " ORDER BY w.heat_index_c DESC;"
    return execute_query(sql, tuple(params) if params else None)


def record_weather_reading(
    location_id: int,
    temperature_c: float,
    humidity_pct: float,
    uv_index: float = 8.0,
    wind_speed_kmh: float = 12.0,
    condition: str = "Sunny",
) -> int:
    """Calculate heat index and alert level, then insert a new localized observation."""
    heat_index_c = calculate_heat_index(temperature_c, humidity_pct)
    alert_level = determine_alert_level(heat_index_c)

    sql = """
    INSERT INTO weather_readings (
        location_id, recorded_at, temperature_c, humidity_pct,
        heat_index_c, uv_index, wind_speed_kmh, condition, alert_level
    ) VALUES (?, datetime('now', 'localtime'), ?, ?, ?, ?, ?, ?, ?);
    """
    return execute_update(
        sql,
        (
            location_id,
            temperature_c,
            humidity_pct,
            heat_index_c,
            uv_index,
            wind_speed_kmh,
            condition,
            alert_level,
        ),
    )


def fetch_live_weather_from_api(latitude: float, longitude: float) -> Optional[Dict[str, Any]]:
    """Fetch real-time weather from Open-Meteo free API (no API key required)."""
    try:
        url = (
            f"https://api.open-meteo.com/v1/forecast?"
            f"latitude={latitude}&longitude={longitude}&"
            f"current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code"
        )
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "SACoolingHub/1.0 (Climate Learnership Project)"},
        )
        with urllib.request.urlopen(req, timeout=5) as response:
            if response.status == 200:
                data = json.loads(response.read().decode("utf-8"))
                current = data.get("current", {})
                temp = current.get("temperature_2m")
                humidity = current.get("relative_humidity_2m")
                wind = current.get("wind_speed_10m")
                return {
                    "temperature_c": temp,
                    "humidity_pct": humidity,
                    "wind_speed_kmh": wind,
                    "heat_index_c": calculate_heat_index(temp, humidity) if temp and humidity else None,
                }
    except Exception:
        return None
    return None
