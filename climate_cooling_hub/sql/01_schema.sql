-- ============================================================================
-- SOUTH AFRICA CLIMATE RESILIENCE & LOCALIZED COOLING SPACES DATABASE
-- Schema Definition (SQLite & SQL Standards)
-- ============================================================================
PRAGMA foreign_keys = ON;
-- Drop tables if they already exist (in reverse dependency order)
DROP TABLE IF EXISTS community_reports;
DROP TABLE IF EXISTS action_guidelines;
DROP TABLE IF EXISTS cooling_spaces;
DROP TABLE IF EXISTS weather_readings;
DROP TABLE IF EXISTS locations;
DROP TABLE IF EXISTS provinces;
-- 1. Provinces of South Africa
CREATE TABLE provinces (
    province_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    capital TEXT NOT NULL,
    climate_zone TEXT NOT NULL
);
-- 2. Localised Municipalities, Towns & Townships
CREATE TABLE locations (
    location_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    province_id INTEGER NOT NULL,
    settlement_type TEXT NOT NULL,
    -- e.g. 'Metropolitan', 'Urban Township', 'Arid Rural', 'Coastal'
    latitude REAL,
    longitude REAL,
    elevation_m INTEGER,
    vulnerability_rating TEXT CHECK(
        vulnerability_rating IN ('Low', 'Moderate', 'High', 'Extreme')
    ),
    FOREIGN KEY (province_id) REFERENCES provinces (province_id) ON DELETE RESTRICT
);
-- 3. Localised Weather Observations & Heat Index
CREATE TABLE weather_readings (
    reading_id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER NOT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    temperature_c REAL NOT NULL,
    humidity_pct REAL NOT NULL,
    heat_index_c REAL NOT NULL,
    uv_index REAL,
    wind_speed_kmh REAL,
    condition TEXT NOT NULL,
    alert_level TEXT NOT NULL CHECK(
        alert_level IN (
            'Normal',
            'Caution',
            'High Risk',
            'Extreme Danger'
        )
    ),
    FOREIGN KEY (location_id) REFERENCES locations (location_id) ON DELETE CASCADE
);
-- 4. Cooling Spaces (Public & Community Shelters during Heatwaves)
CREATE TABLE cooling_spaces (
    space_id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(
        category IN (
            'Public Library',
            'Community Hall',
            'Civic Centre',
            'Municipal Pool',
            'Public Park / Shaded Green Space',
            'Shopping Centre',
            'Misting / Water Point',
            'Health Clinic Shelter'
        )
    ),
    address TEXT NOT NULL,
    has_aircon INTEGER NOT NULL DEFAULT 0,
    -- 1 = Yes, 0 = No
    has_free_entry INTEGER NOT NULL DEFAULT 1,
    -- 1 = Yes, 0 = No
    has_drinking_water INTEGER NOT NULL DEFAULT 1,
    -- 1 = Yes, 0 = No
    has_wheelchair_access INTEGER NOT NULL DEFAULT 1,
    -- 1 = Yes, 0 = No
    has_backup_power INTEGER NOT NULL DEFAULT 0,
    -- 1 = Generator/Solar present
    capacity INTEGER,
    opening_hours TEXT NOT NULL,
    contact_number TEXT,
    FOREIGN KEY (location_id) REFERENCES locations (location_id) ON DELETE CASCADE
);
-- 5. Actionable Guidelines & Climate Safety Actions for Communities
CREATE TABLE action_guidelines (
    action_id INTEGER PRIMARY KEY AUTOINCREMENT,
    alert_level TEXT NOT NULL CHECK(
        alert_level IN (
            'Normal',
            'Caution',
            'High Risk',
            'Extreme Danger'
        )
    ),
    target_group TEXT NOT NULL,
    -- 'General Public', 'Elderly & Children', 'Informal Settlements (Zinc Roofing)', 'Outdoor Workers', 'Pet Owners'
    category TEXT NOT NULL,
    -- 'Hydration', 'Home Cooling', 'Workplace Safety', 'First Aid', 'Community Care'
    action_title TEXT NOT NULL,
    action_description TEXT NOT NULL,
    urgency_level INTEGER NOT NULL DEFAULT 1 -- 1 (Preventative), 2 (Important), 3 (Critical/Urgent)
);
-- 6. Community Feedback & Incident Reports (CRUD practice)
CREATE TABLE community_reports (
    report_id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER NOT NULL,
    reporter_name TEXT NOT NULL,
    issue_type TEXT NOT NULL,
    -- e.g. 'Water Tap Broken', 'Cooling Space Closed', 'Heat Exhaustion Incident'
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(
        status IN ('Pending', 'Investigating', 'Resolved')
    ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id) REFERENCES locations (location_id) ON DELETE CASCADE
);
-- Performance & Query Optimization Indexes
CREATE INDEX idx_locations_province ON locations(province_id);
CREATE INDEX idx_weather_location ON weather_readings(location_id, recorded_at);
CREATE INDEX idx_weather_alert ON weather_readings(alert_level);
CREATE INDEX idx_cooling_spaces_loc ON cooling_spaces(location_id);
CREATE INDEX idx_cooling_spaces_filter ON cooling_spaces(has_free_entry, has_aircon, has_drinking_water);
CREATE INDEX idx_actions_alert_target ON action_guidelines(alert_level, target_group);