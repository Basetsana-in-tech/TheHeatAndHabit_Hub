-- ============================================================================
-- SQL PRACTICE 4: Climate Risk & Resilience Analytics
-- Concept: CASE expressions, Subqueries, Analytical aggregation
-- ============================================================================

-- Exercise 4.1: Climate Risk Summary by Province
-- Aggregate heat severity, count vulnerable towns, and total cooling capacity
SELECT 
    p.name AS province,
    COUNT(DISTINCT l.location_id) AS total_monitored_towns,
    ROUND(AVG(w.temperature_c), 1) AS avg_province_temp,
    MAX(w.heat_index_c) AS max_heat_index,
    COUNT(DISTINCT cs.space_id) AS total_cooling_spaces,
    COALESCE(SUM(cs.capacity), 0) AS total_cooling_capacity
FROM provinces p
JOIN locations l ON p.province_id = l.province_id
LEFT JOIN weather_readings w ON l.location_id = w.location_id
LEFT JOIN cooling_spaces cs ON l.location_id = cs.location_id
GROUP BY p.province_id
ORDER BY max_heat_index DESC;

-- Exercise 4.2: Identifying "Heat Shelter Deserts"
-- Towns under 'High Risk' or 'Extreme Danger' with NO cooling spaces or capacity under 200
SELECT 
    l.name AS location_name,
    p.name AS province,
    w.temperature_c,
    w.heat_index_c,
    w.alert_level,
    l.vulnerability_rating,
    COALESCE(COUNT(cs.space_id), 0) AS cooling_spaces_count,
    COALESCE(SUM(cs.capacity), 0) AS total_capacity,
    CASE 
        WHEN COUNT(cs.space_id) = 0 THEN 'CRITICAL: No Cooling Spaces!'
        WHEN SUM(cs.capacity) < 200 THEN 'WARNING: Insufficient Capacity'
        ELSE 'ADEQUATE'
    END AS resilience_status
FROM locations l
JOIN provinces p ON l.province_id = p.province_id
JOIN weather_readings w ON l.location_id = w.location_id
LEFT JOIN cooling_spaces cs ON l.location_id = cs.location_id
WHERE w.alert_level IN ('High Risk', 'Extreme Danger')
GROUP BY l.location_id
ORDER BY w.heat_index_c DESC;

-- Exercise 4.3: Heatwave Risk Categorization using CASE statement
SELECT 
    l.name AS town,
    w.temperature_c,
    w.humidity_pct,
    w.heat_index_c,
    CASE 
        WHEN w.heat_index_c >= 44 THEN 'Tier 1 - Extreme Danger (Mandatory Cooling Shelter Access)'
        WHEN w.heat_index_c >= 38 THEN 'Tier 2 - High Risk (Limit Outdoor Activity)'
        WHEN w.heat_index_c >= 32 THEN 'Tier 3 - Caution (Hydration Advisory)'
        ELSE 'Tier 4 - Normal (Standard Awareness)'
    END AS heat_risk_category
FROM weather_readings w
JOIN locations l ON w.location_id = l.location_id
ORDER BY w.heat_index_c DESC;

-- Exercise 4.4: Subquery - Cooling spaces in the single hottest town today
SELECT 
    cs.name AS venue_name,
    cs.category,
    cs.address,
    cs.has_aircon,
    cs.has_drinking_water,
    cs.opening_hours
FROM cooling_spaces cs
WHERE cs.location_id = (
    SELECT location_id 
    FROM weather_readings 
    ORDER BY heat_index_c DESC 
    LIMIT 1
);
