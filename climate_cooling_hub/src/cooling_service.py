"""Cooling spaces service: query, filter, and register community cooling refuges,
air-conditioned spaces, misting points, and shaded parks in South Africa.
"""

from typing import Any, Dict, List, Optional, Tuple

from src.database import execute_query, execute_update


def get_cooling_spaces(
    search_query: Optional[str] = None,
    province_code: Optional[str] = None,
    category: Optional[str] = None,
    free_only: bool = False,
    aircon_only: bool = False,
    drinking_water_only: bool = False,
    backup_power_only: bool = False,
) -> List[Dict[str, Any]]:
    """Search and filter registered cooling spaces across South Africa."""
    sql = """
    SELECT 
        cs.space_id,
        cs.name AS space_name,
        cs.category,
        cs.address,
        l.name AS location_name,
        p.name AS province_name,
        p.code AS province_code,
        cs.has_aircon,
        cs.has_free_entry,
        cs.has_drinking_water,
        cs.has_wheelchair_access,
        cs.has_backup_power,
        cs.capacity,
        cs.opening_hours,
        cs.contact_number
    FROM cooling_spaces cs
    JOIN locations l ON cs.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    WHERE 1=1
    """
    params = []

    if search_query:
        sql += " AND (cs.name LIKE ? OR cs.address LIKE ? OR l.name LIKE ?)"
        term = f"%{search_query}%"
        params.extend([term, term, term])

    if province_code:
        sql += " AND p.code = ?"
        params.append(province_code.upper())

    if category:
        sql += " AND cs.category = ?"
        params.append(category)

    if free_only:
        sql += " AND cs.has_free_entry = 1"

    if aircon_only:
        sql += " AND cs.has_aircon = 1"

    if drinking_water_only:
        sql += " AND cs.has_drinking_water = 1"

    if backup_power_only:
        sql += " AND cs.has_backup_power = 1"

    sql += " ORDER BY l.name, cs.name;"
    return execute_query(sql, tuple(params) if params else None)


def get_cooling_spaces_for_location(location_id: int) -> List[Dict[str, Any]]:
    """Retrieve all cooling spaces mapped to a specific location."""
    sql = """
    SELECT 
        cs.space_id,
        cs.name AS space_name,
        cs.category,
        cs.address,
        cs.has_aircon,
        cs.has_free_entry,
        cs.has_drinking_water,
        cs.has_wheelchair_access,
        cs.has_backup_power,
        cs.capacity,
        cs.opening_hours,
        cs.contact_number
    FROM cooling_spaces cs
    WHERE cs.location_id = ?
    ORDER BY cs.has_aircon DESC, cs.has_backup_power DESC, cs.name ASC;
    """
    return execute_query(sql, (location_id,))


def add_cooling_space(
    location_id: int,
    name: str,
    category: str,
    address: str,
    has_aircon: bool = True,
    has_free_entry: bool = True,
    has_drinking_water: bool = True,
    has_wheelchair_access: bool = True,
    has_backup_power: bool = False,
    capacity: Optional[int] = 100,
    opening_hours: str = "Mon-Fri 08:00 - 17:00",
    contact_number: Optional[str] = None,
) -> int:
    """Register a new cooling space into the database (demonstrating SQL INSERT)."""
    sql = """
    INSERT INTO cooling_spaces (
        location_id, name, category, address,
        has_aircon, has_free_entry, has_drinking_water,
        has_wheelchair_access, has_backup_power, capacity,
        opening_hours, contact_number
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    """
    return execute_update(
        sql,
        (
            location_id,
            name,
            category,
            address,
            1 if has_aircon else 0,
            1 if has_free_entry else 0,
            1 if has_drinking_water else 0,
            1 if has_wheelchair_access else 0,
            1 if has_backup_power else 0,
            capacity,
            opening_hours,
            contact_number,
        ),
    )


def get_categories() -> List[str]:
    """Retrieve list of distinct cooling space categories."""
    sql = "SELECT DISTINCT category FROM cooling_spaces ORDER BY category;"
    rows = execute_query(sql)
    return [r["category"] for r in rows]
