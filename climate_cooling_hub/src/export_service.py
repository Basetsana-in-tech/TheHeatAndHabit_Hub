"""Module for exporting database tables and queries to CSV and Excel formats.
Pure Python implementation - zero external dependencies required!
Compatible with Microsoft Excel, Google Sheets, LibreOffice, and Pandas.
"""

import csv
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from src.database import PROJECT_ROOT, execute_query

EXPORTS_DIR = PROJECT_ROOT / "exports"


def ensure_exports_dir() -> Path:
    """Ensure the exports directory exists and return its path."""
    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
    return EXPORTS_DIR


def export_to_csv(
    data: List[Dict[str, Any]],
    filename: str,
    headers: Optional[List[str]] = None,
) -> Path:
    """Export list of dictionaries to a CSV file.
    
    CSV files open natively in Microsoft Excel, Google Sheets, and LibreOffice.
    """
    ensure_exports_dir()
    filepath = EXPORTS_DIR / filename
    if not filepath.name.endswith(".csv"):
        filepath = filepath.with_suffix(".csv")

    if not data:
        with open(filepath, "w", newline="", encoding="utf-8") as f:
            if headers:
                writer = csv.writer(f)
                writer.writerow(headers)
        return filepath

    fieldnames = headers or list(data[0].keys())

    with open(filepath, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for row in data:
            # Clean values to avoid None display
            clean_row = {k: ("" if row.get(k) is None else row.get(k)) for k in fieldnames}
            writer.writerow(clean_row)

    return filepath


def export_to_excel_xml(
    sheets_data: Dict[str, List[Dict[str, Any]]],
    filename: str = "sa_climate_resilience_hub.xls",
) -> Path:
    """Export multiple datasets into a single multi-sheet Excel Workbook.
    
    Uses Microsoft Excel XML SpreadsheetML format (compatible with Excel 2003 through Excel 365).
    Allows multiple tabs/worksheets, bold headers, and column styling without needing openpyxl.
    """
    ensure_exports_dir()
    filepath = EXPORTS_DIR / filename
    if not (filepath.name.endswith(".xls") or filepath.name.endswith(".xml")):
        filepath = filepath.with_suffix(".xls")

    xml_lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<?mso-application progid="Excel.Sheet"?>',
        '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
        ' xmlns:o="urn:schemas-microsoft-com:office:office"',
        ' xmlns:x="urn:schemas-microsoft-com:office:excel"',
        ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"',
        ' xmlns:html="http://www.w3.org/TR/REC-html40">',
        '  <Styles>',
        '    <Style ss:ID="Default" ss:Name="Normal">',
        '      <Alignment ss:Vertical="Bottom"/>',
        '      <Borders/>',
        '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#000000"/>',
        '      <Interior/>',
        '      <NumberFormat/>',
        '      <Protection/>',
        '    </Style>',
        '    <Style ss:ID="HeaderStyle">',
        '      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
        '      <Borders>',
        '        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1B4D3E"/>',
        '      </Borders>',
        '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>',
        '      <Interior ss:Color="#1B4D3E" ss:Pattern="Solid"/>',
        '    </Style>',
        '    <Style ss:ID="AlertExtreme">',
        '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#9C0006" ss:Bold="1"/>',
        '      <Interior ss:Color="#FFC7CE" ss:Pattern="Solid"/>',
        '    </Style>',
        '    <Style ss:ID="AlertHigh">',
        '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#9C6500" ss:Bold="1"/>',
        '      <Interior ss:Color="#FFEB9C" ss:Pattern="Solid"/>',
        '    </Style>',
        '  </Styles>',
    ]

    for sheet_name, rows in sheets_data.items():
        xml_lines.append(f'  <Worksheet ss:Name="{sheet_name}">')
        xml_lines.append('    <Table>')

        if rows:
            headers = list(rows[0].keys())

            # Header row
            xml_lines.append('      <Row ss:Height="24">')
            for h in headers:
                clean_h = str(h).replace("_", " ").title()
                xml_lines.append(f'        <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">{clean_h}</Data></Cell>')
            xml_lines.append('      </Row>')

            # Data rows
            for r in rows:
                xml_lines.append('      <Row>')
                for h in headers:
                    val = r.get(h)
                    if val is None:
                        xml_lines.append('        <Cell><Data ss:Type="String"></Data></Cell>')
                    elif isinstance(val, (int, float)):
                        xml_lines.append(f'        <Cell><Data ss:Type="Number">{val}</Data></Cell>')
                    else:
                        clean_str = (
                            str(val)
                            .replace("&", "&amp;")
                            .replace("<", "&lt;")
                            .replace(">", "&gt;")
                            .replace('"', "&quot;")
                        )
                        style = ""
                        if clean_str == "Extreme Danger":
                            style = ' ss:StyleID="AlertExtreme"'
                        elif clean_str == "High Risk":
                            style = ' ss:StyleID="AlertHigh"'
                        xml_lines.append(f'        <Cell{style}><Data ss:Type="String">{clean_str}</Data></Cell>')
                xml_lines.append('      </Row>')
        else:
            xml_lines.append('      <Row><Cell><Data ss:Type="String">No Data</Data></Cell></Row>')

        xml_lines.append('    </Table>')
        xml_lines.append('  </Worksheet>')

    xml_lines.append('</Workbook>')

    with open(filepath, "w", encoding="utf-8") as f:
        f.write("\n".join(xml_lines))

    return filepath


def export_all_tables_to_csv() -> Dict[str, Path]:
    """Export every database table to its own individual CSV file."""
    tables = [
        "provinces",
        "locations",
        "weather_readings",
        "cooling_spaces",
        "action_guidelines",
        "community_reports",
    ]
    exported_files = {}

    for table in tables:
        sql = f"SELECT * FROM {table};"
        data = execute_query(sql)
        path = export_to_csv(data, f"{table}.csv")
        exported_files[table] = path

    return exported_files


def export_complete_dataset() -> Dict[str, Any]:
    """Export full platform data to both CSVs and a unified multi-sheet Excel Workbook."""
    # 1. Fetch joined user-friendly views
    weather_sql = """
    SELECT 
        l.name AS town,
        p.name AS province,
        p.code AS province_code,
        w.temperature_c,
        w.humidity_pct,
        w.heat_index_c,
        w.alert_level,
        w.condition,
        w.uv_index,
        w.wind_speed_kmh,
        w.recorded_at
    FROM weather_readings w
    JOIN locations l ON w.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    ORDER BY w.heat_index_c DESC;
    """
    weather_data = execute_query(weather_sql)

    cooling_sql = """
    SELECT 
        cs.name AS cooling_space_name,
        cs.category,
        l.name AS town,
        p.name AS province,
        cs.address,
        CASE WHEN cs.has_aircon = 1 THEN 'Yes' ELSE 'No' END AS aircon,
        CASE WHEN cs.has_free_entry = 1 THEN 'Yes' ELSE 'No' END AS free_entry,
        CASE WHEN cs.has_drinking_water = 1 THEN 'Yes' ELSE 'No' END AS drinking_water,
        CASE WHEN cs.has_wheelchair_access = 1 THEN 'Yes' ELSE 'No' END AS wheelchair_access,
        CASE WHEN cs.has_backup_power = 1 THEN 'Yes' ELSE 'No' END AS loadshedding_backup_power,
        cs.capacity,
        cs.opening_hours,
        cs.contact_number
    FROM cooling_spaces cs
    JOIN locations l ON cs.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    ORDER BY l.name, cs.name;
    """
    cooling_data = execute_query(cooling_sql)

    actions_sql = """
    SELECT 
        alert_level,
        target_group,
        category,
        action_title,
        action_description,
        urgency_level
    FROM action_guidelines
    ORDER BY alert_level, urgency_level DESC;
    """
    actions_data = execute_query(actions_sql)

    locations_sql = """
    SELECT 
        l.name AS town,
        p.name AS province,
        p.code AS province_code,
        l.settlement_type,
        l.vulnerability_rating,
        l.elevation_m,
        l.latitude,
        l.longitude
    FROM locations l
    JOIN provinces p ON l.province_id = p.province_id
    ORDER BY p.name, l.name;
    """
    locations_data = execute_query(locations_sql)

    reports_sql = """
    SELECT 
        cr.report_id,
        l.name AS town,
        p.code AS province,
        cr.reporter_name,
        cr.issue_type,
        cr.details,
        cr.status,
        cr.created_at
    FROM community_reports cr
    JOIN locations l ON cr.location_id = l.location_id
    JOIN provinces p ON l.province_id = p.province_id
    ORDER BY cr.created_at DESC;
    """
    reports_data = execute_query(reports_sql)

    # 2. Export individual CSVs
    csv_paths = {
        "weather": export_to_csv(weather_data, "sa_weather_readings.csv"),
        "cooling_spaces": export_to_csv(cooling_data, "sa_cooling_spaces.csv"),
        "actions": export_to_csv(actions_data, "sa_heatwave_action_guidelines.csv"),
        "locations": export_to_csv(locations_data, "sa_locations.csv"),
        "reports": export_to_csv(reports_data, "sa_community_reports.csv"),
    }

    # 3. Export Unified Excel Workbook (Multi-sheet with color coding)
    excel_sheets = {
        "Weather Readings": weather_data,
        "Cooling Refuges": cooling_data,
        "Action Guidelines": actions_data,
        "Monitored Locations": locations_data,
        "Community Reports": reports_data,
    }
    excel_path = export_to_excel_xml(excel_sheets, "sa_climate_cooling_hub_dataset.xls")

    return {
        "csv_files": csv_paths,
        "excel_file": excel_path,
        "export_directory": ensure_exports_dir(),
    }
