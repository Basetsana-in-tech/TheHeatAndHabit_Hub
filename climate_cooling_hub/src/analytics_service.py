"""Climate risk analytics and SQL exercise runner.
Enables complex reporting and direct interactive SQL query execution.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from src.database import PROJECT_ROOT, execute_query, get_connection


def get_province_climate_summary() -> List[Dict[str, Any]]:
    """Generate high-level climate risk and cooling capacity summary by province."""
    sql = """
    SELECT 
        p.code AS province_code,
        p.name AS province_name,
        p.climate_zone,
        COUNT(DISTINCT l.location_id) AS total_locations,
        ROUND(AVG(w.temperature_c), 1) AS avg_temp_c,
        MAX(w.heat_index_c) AS peak_heat_index_c,
        COUNT(DISTINCT cs.space_id) AS cooling_spaces_count,
        COALESCE(SUM(cs.capacity), 0) AS total_cooling_capacity
    FROM provinces p
    LEFT JOIN locations l ON p.province_id = l.province_id
    LEFT JOIN weather_readings w ON l.location_id = w.location_id
    LEFT JOIN cooling_spaces cs ON l.location_id = cs.location_id
    GROUP BY p.province_id
    ORDER BY peak_heat_index_c DESC;
    """
    return execute_query(sql)


def get_heat_shelter_deserts() -> List[Dict[str, Any]]:
    """Identify communities under High Risk or Extreme Danger with inadequate cooling shelter."""
    sql = """
    SELECT 
        l.name AS location_name,
        p.code AS province_code,
        l.settlement_type,
        w.temperature_c,
        w.heat_index_c,
        w.alert_level,
        l.vulnerability_rating,
        COUNT(cs.space_id) AS cooling_spaces_count,
        COALESCE(SUM(cs.capacity), 0) AS total_capacity,
        CASE 
            WHEN COUNT(cs.space_id) = 0 THEN 'CRITICAL: No Cooling Shelters'
            WHEN SUM(cs.capacity) < 200 THEN 'DEFICIT: Low Shelter Capacity'
            ELSE 'MODERATE: Covered'
        END AS resilience_status
    FROM locations l
    JOIN provinces p ON l.province_id = p.province_id
    JOIN weather_readings w ON l.location_id = w.location_id
    LEFT JOIN cooling_spaces cs ON l.location_id = cs.location_id
    WHERE w.alert_level IN ('High Risk', 'Extreme Danger')
    GROUP BY l.location_id
    ORDER BY w.heat_index_c DESC;
    """
    return execute_query(sql)


def get_hottest_locations(limit: int = 5) -> List[Dict[str, Any]]:
    """Get the top hottest locations ranked by current heat index."""
    sql = """
    SELECT 
        l.name AS location_name,
        p.name AS province_name,
        w.temperature_c,
        w.humidity_pct,
        w.heat_index_c,
        w.condition,
        w.alert_level
    FROM weather_readings w
    JOIN locations l ON w.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    ORDER BY w.heat_index_c DESC
    LIMIT ?;
    """
    return execute_query(sql, (limit,))


def run_custom_sql(sql: str) -> Tuple[bool, List[str], List[List[Any]], str]:
    """Execute arbitrary SQL query typed by the user for practice.
    
    Returns: (success, column_names, rows, message)
    """
    try:
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(sql)
            if cursor.description:
                columns = [desc[0] for desc in cursor.description]
                rows = [list(r) for r in cursor.fetchall()]
                return True, columns, rows, f"{len(rows)} row(s) returned."
            else:
                conn.commit()
                return True, [], [], f"Query executed successfully ({cursor.rowcount} row(s) affected)."
    except Exception as e:
        return False, [], [], f"SQL Error: {str(e)}"


def list_sql_practice_files() -> List[Path]:
    """List available practice SQL files in the sql_practice directory."""
    practice_dir = PROJECT_ROOT / "sql_practice"
    if not practice_dir.exists():
        return []
    return sorted(list(practice_dir.glob("*.sql")))
