-- ============================================================================
-- SQL PRACTICE 2: Aggregate Functions & Grouping
-- Concept: COUNT, AVG, MIN, MAX, SUM, GROUP BY, HAVING
-- ============================================================================

-- Exercise 2.1: Count total cooling spaces per category
SELECT 
    category,
    COUNT(*) AS total_venues,
    SUM(capacity) AS total_capacity,
    SUM(has_aircon) AS venues_with_aircon,
    SUM(has_backup_power) AS venues_with_generator
FROM cooling_spaces
GROUP BY category
ORDER BY total_venues DESC;

-- Exercise 2.2: Average, minimum, and maximum temperature by alert level
SELECT 
    alert_level,
    COUNT(*) AS reading_count,
    ROUND(AVG(temperature_c), 2) AS avg_temperature,
    ROUND(AVG(heat_index_c), 2) AS avg_heat_index,
    MIN(temperature_c) AS min_temperature,
    MAX(temperature_c) AS max_temperature
FROM weather_readings
GROUP BY alert_level
ORDER BY avg_heat_index DESC;

-- Exercise 2.3: Count of locations per province code
SELECT 
    p.code AS province_code,
    p.name AS province_name,
    COUNT(l.location_id) AS total_locations
FROM provinces p
LEFT JOIN locations l ON p.province_id = l.province_id
GROUP BY p.province_id
ORDER BY total_locations DESC;

-- Exercise 2.4: Find categories of cooling spaces with an average capacity greater than 250
SELECT 
    category,
    COUNT(*) AS venue_count,
    ROUND(AVG(capacity), 1) AS avg_capacity
FROM cooling_spaces
GROUP BY category
HAVING AVG(capacity) > 250
ORDER BY avg_capacity DESC;

-- Exercise 2.5: Count of action guidelines per alert level and target group
SELECT 
    alert_level,
    target_group,
    COUNT(*) AS total_guidelines
FROM action_guidelines
GROUP BY alert_level, target_group
ORDER BY alert_level, total_guidelines DESC;
