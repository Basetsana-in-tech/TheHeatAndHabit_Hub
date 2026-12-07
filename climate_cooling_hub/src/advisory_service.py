"""Advisory & Community Action service: practical heatwave survival guidelines,
climate adaptation measures, and community incident reports.
"""

from typing import Any, Dict, List, Optional

from src.database import execute_query, execute_update
from src.weather_service import determine_alert_level


def get_action_guidelines(
    alert_level: Optional[str] = None,
    target_group: Optional[str] = None,
    category: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Retrieve actionable climate safety guidelines filtered by alert and target group."""
    sql = """
    SELECT 
        action_id,
        alert_level,
        target_group,
        category,
        action_title,
        action_description,
        urgency_level
    FROM action_guidelines
    WHERE 1=1
    """
    params = []

    if alert_level:
        sql += " AND alert_level = ?"
        params.append(alert_level)

    if target_group:
        sql += " AND target_group = ?"
        params.append(target_group)

    if category:
        sql += " AND category = ?"
        params.append(category)

    sql += " ORDER BY urgency_level DESC, action_title ASC;"
    return execute_query(sql, tuple(params) if params else None)


def get_actions_for_heat_index(
    heat_index_c: float,
    target_group: Optional[str] = None,
) -> Dict[str, Any]:
    """Retrieve full advisory package based on calculated Heat Index."""
    alert_level = determine_alert_level(heat_index_c)
    actions = get_action_guidelines(alert_level=alert_level, target_group=target_group)

    return {
        "heat_index_c": heat_index_c,
        "alert_level": alert_level,
        "actions": actions,
    }


def get_target_groups() -> List[str]:
    """Get distinct target groups for community advisory."""
    sql = "SELECT DISTINCT target_group FROM action_guidelines ORDER BY target_group;"
    rows = execute_query(sql)
    return [r["target_group"] for r in rows]


def submit_community_report(
    location_id: int,
    reporter_name: str,
    issue_type: str,
    details: str,
) -> int:
    """Submit a community issue report (e.g. Broken water tap, overflowing shelter)."""
    sql = """
    INSERT INTO community_reports (location_id, reporter_name, issue_type, details, status)
    VALUES (?, ?, ?, ?, 'Pending');
    """
    return execute_update(sql, (location_id, reporter_name, issue_type, details))


def get_community_reports(status: Optional[str] = None) -> List[Dict[str, Any]]:
    """Retrieve community incident reports with location and province details."""
    sql = """
    SELECT 
        cr.report_id,
        cr.location_id,
        l.name AS location_name,
        p.code AS province_code,
        cr.reporter_name,
        cr.issue_type,
        cr.details,
        cr.status,
        cr.created_at
    FROM community_reports cr
    JOIN locations l ON cr.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    """
    params = []
    if status:
        sql += " WHERE cr.status = ?"
        params.append(status)

    sql += " ORDER BY cr.created_at DESC;"
    return execute_query(sql, tuple(params) if params else None)


def update_report_status(report_id: int, status: str) -> int:
    """Update status of a community report (Pending, Investigating, Resolved)."""
    sql = "UPDATE community_reports SET status = ? WHERE report_id = ?;"
    return execute_update(sql, (status, report_id))
