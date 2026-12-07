-- ============================================================================
-- SQL PRACTICE 1: Filtering, Searching and Sorting
-- Concept: SELECT, WHERE, LIKE, BETWEEN, IN, ORDER BY, LIMIT
-- ============================================================================

-- Exercise 1.1: List all locations in Gauteng (province_id = 1)
SELECT location_id, name, settlement_type, vulnerability_rating
FROM locations
WHERE province_id = 1
ORDER BY name ASC;

-- Exercise 1.2: Find all weather readings where the temperature exceeds 35°C
SELECT reading_id, location_id, temperature_c, heat_index_c, alert_level
FROM weather_readings
WHERE temperature_c >= 35.0
ORDER BY temperature_c DESC;

-- Exercise 1.3: Find cooling spaces that offer BOTH free entry AND drinking water
SELECT space_id, name, category, address, opening_hours
FROM cooling_spaces
WHERE has_free_entry = 1 
  AND has_drinking_water = 1;

-- Exercise 1.4: Search for cooling spaces containing 'Library' in their name
SELECT space_id, name, category, address, contact_number
FROM cooling_spaces
WHERE name LIKE '%Library%';

-- Exercise 1.5: Find locations classified as 'High' or 'Extreme' vulnerability
SELECT name, settlement_type, elevation_m, vulnerability_rating
FROM locations
WHERE vulnerability_rating IN ('High', 'Extreme')
ORDER BY vulnerability_rating DESC, name ASC;

-- Exercise 1.6: Top 5 hottest locations by recorded Heat Index
SELECT location_id, recorded_at, temperature_c, humidity_pct, heat_index_c, alert_level
FROM weather_readings
ORDER BY heat_index_c DESC
LIMIT 5;
