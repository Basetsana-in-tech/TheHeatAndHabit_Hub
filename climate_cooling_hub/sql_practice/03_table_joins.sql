-- ============================================================================
-- SQL PRACTICE 3: Relational Table Joins
-- Concept: INNER JOIN, LEFT JOIN, multi-table queries
-- ============================================================================

-- Exercise 3.1: Join Locations with Provinces
-- Display town name, province name, code, climate zone, and vulnerability
SELECT 
    l.location_id,
    l.name AS location_name,
    p.name AS province_name,
    p.code AS province_code,
    p.climate_zone,
    l.settlement_type,
    l.vulnerability_rating
FROM locations l
INNER JOIN provinces p ON l.province_id = p.province_id
ORDER BY p.name, l.name;

-- Exercise 3.2: Complete Weather Board (Weather + Location + Province)
-- Joins 3 tables together
SELECT 
    l.name AS town,
    p.name AS province,
    w.temperature_c,
    w.humidity_pct,
    w.heat_index_c,
    w.alert_level,
    w.condition,
    w.recorded_at
FROM weather_readings w
INNER JOIN locations l ON w.location_id = l.location_id
INNER JOIN provinces p ON l.province_id = p.province_id
ORDER BY w.heat_index_c DESC;

-- Exercise 3.3: Directory of Cooling Spaces with Location Details
SELECT 
    cs.name AS cooling_space,
    cs.category,
    cs.address,
    l.name AS town,
    p.code AS province,
    cs.has_aircon,
    cs.has_drinking_water,
    cs.has_backup_power,
    cs.capacity,
    cs.opening_hours
FROM cooling_spaces cs
INNER JOIN locations l ON cs.location_id = l.location_id
INNER JOIN provinces p ON l.province_id = p.province_id
ORDER BY l.name, cs.name;

-- Exercise 3.4: LEFT JOIN to find Locations WITHOUT any cooling spaces recorded
-- This is a key climate resilience query to identify shelter deserts!
SELECT 
    l.location_id,
    l.name AS location_name,
    p.name AS province,
    l.vulnerability_rating,
    COUNT(cs.space_id) AS registered_cooling_spaces
FROM locations l
INNER JOIN provinces p ON l.province_id = p.province_id
LEFT JOIN cooling_spaces cs ON l.location_id = cs.location_id
GROUP BY l.location_id
HAVING COUNT(cs.space_id) = 0
ORDER BY l.vulnerability_rating DESC;

-- Exercise 3.5: Join Community Reports with Location & Province
SELECT 
    cr.report_id,
    l.name AS town,
    p.name AS province,
    cr.reporter_name,
    cr.issue_type,
    cr.details,
    cr.status,
    cr.created_at
FROM community_reports cr
INNER JOIN locations l ON cr.location_id = l.location_id
INNER JOIN provinces p ON l.province_id = p.province_id
ORDER BY cr.created_at DESC;
