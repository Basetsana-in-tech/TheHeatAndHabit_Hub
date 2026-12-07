-- ============================================================================
-- SQL PRACTICE 5: Data Modification (CRUD & Transactions)
-- Concept: INSERT, UPDATE, DELETE, PRAGMA foreign_keys, BEGIN TRANSACTION
-- ============================================================================

-- Exercise 5.1: INSERT a new location (e.g. Alexandra Township, Gauteng)
INSERT INTO locations (name, province_id, settlement_type, latitude, longitude, elevation_m, vulnerability_rating)
VALUES ('Alexandra Township', 1, 'Urban Township', -26.1042, 28.0964, 1560, 'Extreme');

-- Exercise 5.2: INSERT a cooling space for the new location
INSERT INTO cooling_spaces (location_id, name, category, address, has_aircon, has_free_entry, has_drinking_water, has_wheelchair_access, has_backup_power, capacity, opening_hours, contact_number)
VALUES (
    (SELECT location_id FROM locations WHERE name = 'Alexandra Township'),
    'Sankopano Community Centre Hub',
    'Community Hall',
    'Corner 12th Avenue & Selborne Rd, Alexandra',
    1, 1, 1, 1, 1, 300,
    'Mon-Sun 08:00 - 18:00',
    '011 882 1200'
);

-- Exercise 5.3: INSERT a new weather reading
INSERT INTO weather_readings (location_id, recorded_at, temperature_c, humidity_pct, heat_index_c, uv_index, wind_speed_kmh, condition, alert_level)
VALUES (
    (SELECT location_id FROM locations WHERE name = 'Alexandra Township'),
    CURRENT_TIMESTAMP,
    33.8, 29.0, 34.9, 10.1, 12.0,
    'Scorching Sun',
    'Caution'
);

-- Exercise 5.4: UPDATE an existing cooling space's backup power status
UPDATE cooling_spaces
SET has_backup_power = 1,
    opening_hours = 'Daily 07:30 - 19:00'
WHERE name = 'Jabavu Community Centre & Pool';

-- Exercise 5.5: UPDATE a community report status to 'Resolved'
UPDATE community_reports
SET status = 'Resolved'
WHERE report_id = 1;

-- Exercise 5.6: Safely log a report and verify
INSERT INTO community_reports (location_id, reporter_name, issue_type, details, status)
VALUES (
    (SELECT location_id FROM locations WHERE name = 'Upington'),
    'Kagiso P.',
    'High Demand at Oasis Center',
    'Community hall has reached full capacity due to 41.5°C heat.',
    'Pending'
);

-- Exercise 5.7: Verify the newly created data
SELECT 
    l.name AS town,
    cs.name AS cooling_space,
    w.temperature_c,
    w.heat_index_c,
    w.alert_level
FROM locations l
LEFT JOIN cooling_spaces cs ON l.location_id = cs.location_id
LEFT JOIN weather_readings w ON l.location_id = w.location_id
WHERE l.name = 'Alexandra Township';
