-- ============================================================================
-- SOUTH AFRICA CLIMATE RESILIENCE & LOCALIZED COOLING SPACES DATABASE
-- Seed Data: Provinces, Locations, Readings, Cooling Spaces, Action Guidelines
-- ============================================================================

-- 1. Insert 9 Provinces
INSERT INTO provinces (name, code, capital, climate_zone) VALUES
('Gauteng', 'GP', 'Johannesburg', 'Highveld Continental'),
('Western Cape', 'WC', 'Cape Town', 'Mediterranean / Coastal'),
('KwaZulu-Natal', 'KZN', 'Pietermaritzburg', 'Subtropical Humid / Coastal'),
('Eastern Cape', 'EC', 'Bhisho', 'Temperate / Maritime'),
('Free State', 'FS', 'Bloemfontein', 'Semi-arid Continental'),
('Limpopo', 'LP', 'Polokwane', 'Subtropical / Arid Bushveld'),
('Mpumalanga', 'MP', 'Mbombela', 'Subtropical Lowveld'),
('North West', 'NW', 'Mahikeng', 'Semi-arid Bushveld'),
('Northern Cape', 'NC', 'Kimberley', 'Arid / Desert / Karoo');

-- 2. Insert Locations (Municipalities, Towns, Townships)
INSERT INTO locations (name, province_id, settlement_type, latitude, longitude, elevation_m, vulnerability_rating) VALUES
('Johannesburg Central', 1, 'Metropolitan', -26.2041, 28.0473, 1753, 'Moderate'),
('Soweto', 1, 'Urban Township', -26.2485, 27.8540, 1618, 'High'),
('Pretoria Central', 1, 'Metropolitan', -25.7479, 28.2293, 1339, 'Moderate'),
('Cape Town CBD', 2, 'Metropolitan', -33.9249, 18.4241, 25, 'Low'),
('Khayelitsha', 2, 'Urban Township', -34.0384, 18.6750, 15, 'Extreme'),
('Durban Central', 3, 'Coastal Urban', -29.8587, 31.0218, 10, 'High'),
('Umlazi', 3, 'Urban Township', -29.9723, 30.8841, 120, 'High'),
('Gqeberha (PE)', 4, 'Coastal Urban', -33.9608, 25.6022, 18, 'Moderate'),
('Bloemfontein', 5, 'Inland City', -29.1167, 26.2167, 1395, 'High'),
('Upington', 9, 'Arid Rural / Urban', -28.4478, 21.2561, 805, 'Extreme'),
('Kimberley', 9, 'Semi-arid City', -28.7419, 24.7719, 1200, 'High'),
('Polokwane', 6, 'Inland City', -23.9045, 29.4688, 1312, 'High'),
('Musina', 6, 'Arid Border Town', -22.3397, 30.0407, 560, 'Extreme'),
('Mbombela (Nelspruit)', 7, 'Subtropical Valley', -25.4753, 30.9694, 670, 'High'),
('Rustenburg', 8, 'Mining Town', -25.6667, 27.2417, 1170, 'High'),
('Mahikeng', 8, 'Semi-arid City', -25.8652, 25.6442, 1280, 'Moderate');

-- 3. Insert Weather Readings (Demonstrating varying severity across SA)
INSERT INTO weather_readings (location_id, recorded_at, temperature_c, humidity_pct, heat_index_c, uv_index, wind_speed_kmh, condition, alert_level) VALUES
-- Upington (Scorching dry heat)
(10, '2026-11-16 11:30:00', 41.5, 18.0, 43.2, 11.5, 14.2, 'Dry & Scorching Heatwave', 'Extreme Danger'),
-- Musina (Severe border heat)
(13, '2026-11-16 12:00:00', 39.8, 32.0, 45.4, 11.8, 8.5, 'Blistering Heatwave', 'Extreme Danger'),
-- Durban Central (High humidity drives heat index up)
(6, '2026-11-16 12:30:00', 33.5, 78.0, 45.1, 9.8, 12.0, 'Intense Humid Heat', 'Extreme Danger'),
-- Umlazi (High humidity township)
(7, '2026-11-16 12:45:00', 34.0, 75.0, 45.8, 10.0, 10.0, 'Severe Muggy Heat', 'Extreme Danger'),
-- Soweto (High heat + informal density)
(2, '2026-11-16 13:00:00', 34.2, 32.0, 35.8, 10.2, 15.0, 'Intense Sunshine', 'High Risk'),
-- Pretoria Central (Hot Highveld heat)
(3, '2026-11-16 13:15:00', 35.8, 28.0, 37.1, 10.8, 11.0, 'Hot & Dry Heatwave', 'High Risk'),
-- Johannesburg Central
(1, '2026-11-16 13:00:00', 32.4, 30.0, 33.0, 9.5, 16.5, 'Sunny & Hot', 'Caution'),
-- Khayelitsha (Cape heat with coastal breeze)
(5, '2026-11-16 13:20:00', 35.2, 42.0, 38.6, 9.0, 22.0, 'Bergwind Heatwave', 'High Risk'),
-- Cape Town CBD
(4, '2026-11-16 13:20:00', 29.0, 52.0, 30.4, 8.5, 24.0, 'Warm Bergwind Day', 'Normal'),
-- Kimberley
(11, '2026-11-16 12:15:00', 38.2, 22.0, 39.6, 11.0, 17.0, 'Scorching Sun', 'High Risk'),
-- Bloemfontein
(9, '2026-11-16 12:30:00', 36.5, 24.0, 37.4, 10.5, 13.0, 'Harsh Inland Heat', 'High Risk'),
-- Rustenburg
(15, '2026-11-16 13:00:00', 37.1, 26.0, 38.8, 10.6, 9.0, 'Hot & Still', 'High Risk'),
-- Polokwane
(12, '2026-11-16 12:45:00', 35.0, 34.0, 37.5, 10.2, 11.0, 'Intense Heat', 'High Risk'),
-- Mbombela
(14, '2026-11-16 13:00:00', 36.0, 60.0, 44.2, 10.1, 7.5, 'Steamy Subtropical Heat', 'Extreme Danger'),
-- Gqeberha
(8, '2026-11-16 12:00:00', 27.5, 65.0, 29.2, 8.0, 28.0, 'Mild Coastal Breeze', 'Normal'),
-- Mahikeng
(16, '2026-11-16 12:30:00', 36.2, 23.0, 37.0, 10.4, 14.0, 'Dry Heat', 'High Risk');

-- 4. Insert Cooling Spaces (Designated community refuges)
INSERT INTO cooling_spaces (location_id, name, category, address, has_aircon, has_free_entry, has_drinking_water, has_wheelchair_access, has_backup_power, capacity, opening_hours, contact_number) VALUES
-- Johannesburg & Soweto
(1, 'Johannesburg City Central Library', 'Public Library', 'Corner Market & Fraser St, JHB CBD', 1, 1, 1, 1, 1, 350, 'Mon-Sat 09:00 - 17:00', '011 226 0900'),
(1, 'Joubert Park Community Conservatory & Shade', 'Public Park / Shaded Green Space', 'Joubert Park, Johannesburg', 0, 1, 1, 1, 0, 200, 'Daily 08:00 - 18:00', '011 725 3180'),
(2, 'Soweto Theatre Cultural Shelter', 'Community Hall', 'Corner Bolani Link & Bolani Rd, Jabulani, Soweto', 1, 1, 1, 1, 1, 400, 'Mon-Sun 08:30 - 18:00', '011 930 7461'),
(2, 'Jabavu Community Centre & Pool', 'Municipal Pool', 'Stand 1530, Jabavu, Soweto', 0, 1, 1, 1, 0, 180, 'Daily 10:00 - 17:30', '011 982 1045'),
(2, 'Moletsane Civic Hall Cooling Hub', 'Civic Centre', '282 Mohale St, Moletsane, Soweto', 1, 1, 1, 1, 1, 250, 'Mon-Fri 08:00 - 16:30', '011 984 5500'),

-- Pretoria
(3, 'National Library of South Africa', 'Public Library', '228 Johannes Ramokhoase St, Pretoria Central', 1, 1, 1, 1, 1, 500, 'Mon-Fri 08:30 - 16:30', '012 401 9700'),
(3, 'Pretoria Burgers Park Shaded Refuge', 'Public Park / Shaded Green Space', 'Corner Andries & Jacob Mare St, Pretoria', 0, 1, 1, 1, 0, 300, 'Daily 07:00 - 18:00', '012 358 0000'),

-- Upington (Northern Cape - Priority zone)
(10, 'Upington Municipal Oasis Center', 'Community Hall', 'Market Square, Scott St, Upington', 1, 1, 1, 1, 1, 300, 'Mon-Sun 08:00 - 19:00', '054 338 7000'),
(10, 'Upington Public Library Cooling Hub', 'Public Library', 'Le Roux St, Upington Central', 1, 1, 1, 1, 1, 120, 'Mon-Fri 09:00 - 17:00', '054 338 7025'),
(10, 'Orange River Bank Shaded Community Park', 'Public Park / Shaded Green Space', 'Park Road along Orange River, Upington', 0, 1, 1, 0, 0, 250, 'Open 24/7', '054 338 7000'),

-- Musina (Limpopo - Priority zone)
(13, 'Musina Civic Centre Assembly Hall', 'Civic Centre', '21 Irwin St, Musina Central', 1, 1, 1, 1, 1, 280, 'Mon-Sun 08:00 - 18:00', '015 534 6100'),
(13, 'Musina Nancefield Community Shade Clinic Shelter', 'Health Clinic Shelter', 'Nancefield Township, Musina', 1, 1, 1, 1, 1, 150, 'Daily 07:30 - 17:00', '015 534 2200'),

-- Durban & Umlazi
(6, 'Durban Central Library (City Hall)', 'Public Library', 'Anton Lembede St, Durban Central', 1, 1, 1, 1, 1, 450, 'Mon-Fri 09:00 - 17:00', '031 311 1111'),
(6, 'North Beach Shaded Promenade Mist Stations', 'Misting / Water Point', 'Snell Parade, North Beach, Durban', 0, 1, 1, 1, 0, 600, 'Daily 06:00 - 20:00', '031 322 4000'),
(7, 'Umlazi Mega City Public Rest Atrium', 'Shopping Centre', '50 Mangosuthu Highway, Umlazi V, Umlazi', 1, 1, 1, 1, 1, 500, 'Daily 08:00 - 19:00', '031 902 8202'),
(7, 'Umlazi W-Section Community Hall', 'Community Hall', 'W-Section Main Rd, Umlazi', 0, 1, 1, 1, 0, 200, 'Mon-Fri 08:00 - 16:30', '031 311 8800'),

-- Cape Town & Khayelitsha
(4, 'Cape Town Central Library (Old Drill Hall)', 'Public Library', '1 Parade St, Cape Town CBD', 1, 1, 1, 1, 1, 400, 'Mon-Sat 09:00 - 17:00', '021 444 0982'),
(4, 'Company Gardens Shaded Sanctuary', 'Public Park / Shaded Green Space', 'Queen Victoria St, Cape Town', 0, 1, 1, 1, 0, 800, 'Daily 07:00 - 19:00', '021 444 0430'),
(5, 'Lookout Hill Tourism & Civic Center', 'Civic Centre', 'Corner Mew Way & Spine Rd, Ilitha Park, Khayelitsha', 1, 1, 1, 1, 1, 350, 'Daily 08:00 - 18:00', '021 361 7098'),
(5, 'Khayelitsha Resource Centre (KRC)', 'Community Hall', 'Steve Biko Rd, Harare, Khayelitsha', 1, 1, 1, 1, 1, 250, 'Mon-Fri 08:00 - 17:00', '021 364 4300'),
(5, 'Site B Youth Centre & Pool', 'Municipal Pool', 'Sulani Drive, Site B, Khayelitsha', 0, 1, 1, 1, 0, 150, 'Daily 10:00 - 17:00', '021 361 4001'),

-- Kimberley & Bloemfontein
(11, 'Kimberley Africana Library Refuge', 'Public Library', '65 Dutoitspan Rd, Belgravia, Kimberley', 1, 1, 1, 1, 1, 150, 'Mon-Fri 08:30 - 16:30', '053 830 6247'),
(9, 'Bloemfontein City Hall & Civic Hub', 'Civic Centre', 'President Brand St, Bloemfontein Central', 1, 1, 1, 1, 1, 300, 'Mon-Fri 08:00 - 17:00', '051 405 8911'),

-- Rustenburg & Polokwane
(15, 'Rustenburg Civic Centre Hall', 'Civic Centre', 'Corner Nelson Mandela & Beyers Naude Dr, Rustenburg', 1, 1, 1, 1, 1, 350, 'Mon-Fri 08:00 - 16:30', '014 590 3111'),
(12, 'Polokwane City Library', 'Public Library', 'Corner Landdros Mare & Bodenstein St, Polokwane', 1, 1, 1, 1, 1, 250, 'Mon-Fri 08:00 - 17:00', '015 290 2000');

-- 5. Insert Climate Change Action Guidelines (Localised practical advice for heatwaves)
INSERT INTO action_guidelines (alert_level, target_group, category, action_title, action_description, urgency_level) VALUES
-- Normal Level
('Normal', 'General Public', 'Hydration', 'Maintain Daily Hydration', 'Drink 2 to 2.5 litres of clean water per day, even if not actively thirsty.', 1),
('Normal', 'Pet Owners', 'Pet Care', 'Provide Fresh Water & Shade', 'Ensure pets have shaded areas in the yard and bowls of clean water replaced daily.', 1),

-- Caution Level (Heat Index 32°C - 38°C)
('Caution', 'General Public', 'Hydration', 'Increase Water Intake', 'Carry a refillable water bottle. Avoid excessive tea, coffee, alcohol, or sugary sodas which cause dehydration.', 1),
('Caution', 'Outdoor Workers', 'Workplace Safety', 'Take Scheduled Shade Breaks', 'Take a 10-minute shaded rest break every hour. Wear wide-brim hats and lightweight, light-coloured cotton clothes.', 2),
('Caution', 'Informal Settlements (Zinc Roofing)', 'Home Cooling', 'Passive Cross-Ventilation', 'Open windows and doors on opposite sides of your dwelling to create a cross-breeze. Hang damp cotton sheets over sunny windows.', 2),
('Caution', 'Elderly & Children', 'Community Care', 'Avoid Midday Direct Sunlight', 'Keep infants and elders in coolest indoor rooms between 11:00 and 15:00 when UV and temperatures peak.', 2),

-- High Risk Level (Heat Index 38°C - 44°C)
('High Risk', 'General Public', 'Home Cooling', 'Locate Your Nearest Free Cooling Space', 'If your home exceeds 33°C indoors, spend 2 to 4 hours in a free public library, community hall, or shaded park.', 3),
('High Risk', 'Informal Settlements (Zinc Roofing)', 'Home Cooling', 'Roof Shade Cloth & Cardboard Insulation', 'Place shade netting, cardboard, or reflective material over corrugated iron roofs to drastically reduce radiant indoor heat.', 3),
('High Risk', 'Informal Settlements (Zinc Roofing)', 'Hydration', 'Emergency Oral Rehydration Solution (ORS)', 'In case of mild dizziness or cramping: mix 1 litre of clean water with 6 level teaspoons of sugar and half a teaspoon of salt.', 3),
('High Risk', 'Elderly & Children', 'Community Care', 'Active Buddy Checking System', 'Check on neighbours over 65 or living alone twice daily. High ambient temperatures strain the cardiovascular system.', 3),
('High Risk', 'Outdoor Workers', 'Workplace Safety', 'Mandatory 15-Min Breaks & Salt Replacement', 'Employers must provide shaded resting areas, cool drinking water, and adjust heavy manual work to early mornings (06:00 - 10:00).', 3),
('High Risk', 'Pet Owners', 'Pet Care', 'Prevent Burnt Paws & Dehydration', 'Do not walk dogs on hot tar or asphalt between 10:00 and 17:00 (if it is too hot for bare feet, it burns paw pads).', 2),

-- Extreme Danger Level (Heat Index 44°C+)
('Extreme Danger', 'General Public', 'First Aid', 'Recognise Life-Threatening Heatstroke', 'Warning signs: hot red dry skin, lack of sweat, confusion, vomiting, rapid pulse. Call 112 immediately! Heatstroke is a medical emergency.', 3),
('Extreme Danger', 'General Public', 'First Aid', 'Immediate Heatstroke First Aid', 'While waiting for ambulance: Move person to aircon/shade, loosen clothing, apply cold wet cloths or ice packs to neck, armpits, and groin, fan vigorously.', 3),
('Extreme Danger', 'Informal Settlements (Zinc Roofing)', 'Home Cooling', 'Evacuate to Designated Cooling Shelters', 'Temperatures inside zinc shacks can reach 48°C - 55°C. Evacuate during peak heat hours to the nearest municipal cooling centre or civic hall.', 3),
('Extreme Danger', 'Elderly & Children', 'Community Care', 'Continuous Fan & Misting', 'Never leave children or disabled individuals inside parked cars even for one minute. Mist skin with water while using electric or manual fans.', 3),
('Extreme Danger', 'Outdoor Workers', 'Workplace Safety', 'Cease Strenuous Outdoor Labour', 'Halt non-essential heavy manual labour during peak afternoon hours. Move all tasks under shade.', 3);

-- 6. Insert Sample Community Reports (to test queries & CRUD)
INSERT INTO community_reports (location_id, reporter_name, issue_type, details, status) VALUES
(2, 'Thabo M.', 'Cooling Space Closed', 'Moletsane Civic Hall was closed at 14:00 during the heatwave yesterday due to maintenance.', 'Investigating'),
(10, 'Sipho K.', 'Water Tap Broken', 'Public drinking water dispenser at Scott Street outside Oasis center has low pressure.', 'Pending'),
(5, 'Nomvula Z.', 'New Shaded Space Identified', 'Community church on Spine Road offering free shaded hall and cold water to pensioners.', 'Resolved');
