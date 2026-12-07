// Geographic coordinates for South African cities, towns, suburbs & townships across all 9 provinces (live weather comes from Open-Meteo).
export const SA_PROVINCES_ORDER = [
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Limpopo',
  'Mpumalanga',
  'Free State',
  'North West',
  'Northern Cape',
];

export const SA_CITIES_COORDS = [
  // Gauteng
  { id: 'johannesburg', city: 'Johannesburg', province: 'Gauteng', name: 'Johannesburg, Gauteng', lat: -26.2041, lon: 28.0473 },
  { id: 'pretoria', city: 'Pretoria', province: 'Gauteng', name: 'Pretoria, Gauteng', lat: -25.7479, lon: 28.2293 },
  { id: 'centurion', city: 'Centurion', province: 'Gauteng', name: 'Centurion, Gauteng', lat: -25.8603, lon: 28.1894 },
  { id: 'sandton', city: 'Sandton', province: 'Gauteng', name: 'Sandton, Gauteng', lat: -26.1076, lon: 28.0567 },
  { id: 'midrand', city: 'Midrand', province: 'Gauteng', name: 'Midrand, Gauteng', lat: -25.9895, lon: 28.1284 },
  { id: 'randburg', city: 'Randburg', province: 'Gauteng', name: 'Randburg, Gauteng', lat: -26.0941, lon: 28.0064 },
  { id: 'roodepoort', city: 'Roodepoort', province: 'Gauteng', name: 'Roodepoort, Gauteng', lat: -26.1625, lon: 27.8725 },
  { id: 'soweto', city: 'Soweto', province: 'Gauteng', name: 'Soweto, Gauteng', lat: -26.2485, lon: 27.854 },
  { id: 'alexandra', city: 'Alexandra', province: 'Gauteng', name: 'Alexandra, Gauteng', lat: -26.1036, lon: 28.0994 },
  { id: 'tembisa', city: 'Tembisa', province: 'Gauteng', name: 'Tembisa, Gauteng', lat: -26.0005, lon: 28.2266 },
  { id: 'mamelodi', city: 'Mamelodi', province: 'Gauteng', name: 'Mamelodi, Gauteng', lat: -25.7167, lon: 28.3667 },
  { id: 'soshanguve', city: 'Soshanguve', province: 'Gauteng', name: 'Soshanguve, Gauteng', lat: -25.5136, lon: 28.1003 },
  { id: 'atteridgeville', city: 'Atteridgeville', province: 'Gauteng', name: 'Atteridgeville, Gauteng', lat: -25.7747, lon: 28.075 },
  { id: 'temba', city: 'Temba', province: 'Gauteng', name: 'Temba, Gauteng', lat: -25.3833, lon: 28.2667 },
  { id: 'hammanskraal', city: 'Hammanskraal', province: 'Gauteng', name: 'Hammanskraal, Gauteng', lat: -25.4, lon: 28.2667 },
  { id: 'benoni', city: 'Benoni', province: 'Gauteng', name: 'Benoni, Gauteng', lat: -26.1885, lon: 28.3208 },
  { id: 'boksburg', city: 'Boksburg', province: 'Gauteng', name: 'Boksburg, Gauteng', lat: -26.212, lon: 28.2596 },
  { id: 'kempton-park', city: 'Kempton Park', province: 'Gauteng', name: 'Kempton Park, Gauteng', lat: -26.1006, lon: 28.2308 },
  { id: 'germiston', city: 'Germiston', province: 'Gauteng', name: 'Germiston, Gauteng', lat: -26.2178, lon: 28.1674 },
  { id: 'springs', city: 'Springs', province: 'Gauteng', name: 'Springs, Gauteng', lat: -26.2547, lon: 28.4426 },
  { id: 'krugersdorp', city: 'Krugersdorp', province: 'Gauteng', name: 'Krugersdorp, Gauteng', lat: -26.0858, lon: 27.7752 },
  { id: 'vereeniging', city: 'Vereeniging', province: 'Gauteng', name: 'Vereeniging, Gauteng', lat: -26.6731, lon: 27.9262 },
  { id: 'vanderbijlpark', city: 'Vanderbijlpark', province: 'Gauteng', name: 'Vanderbijlpark, Gauteng', lat: -26.7117, lon: 27.8379 },

  // Western Cape
  { id: 'cape-town', city: 'Cape Town', province: 'Western Cape', name: 'Cape Town, Western Cape', lat: -33.9249, lon: 18.4241 },
  { id: 'khayelitsha', city: 'Khayelitsha', province: 'Western Cape', name: 'Khayelitsha, Western Cape', lat: -34.0378, lon: 18.6746 },
  { id: 'mitchells-plain', city: 'Mitchells Plain', province: 'Western Cape', name: 'Mitchells Plain, Western Cape', lat: -34.0486, lon: 18.6194 },
  { id: 'bellville', city: 'Bellville', province: 'Western Cape', name: 'Bellville, Western Cape', lat: -33.8943, lon: 18.6294 },
  { id: 'stellenbosch', city: 'Stellenbosch', province: 'Western Cape', name: 'Stellenbosch, Western Cape', lat: -33.9321, lon: 18.8602 },
  { id: 'paarl', city: 'Paarl', province: 'Western Cape', name: 'Paarl, Western Cape', lat: -33.7342, lon: 18.9621 },
  { id: 'somerset-west', city: 'Somerset West', province: 'Western Cape', name: 'Somerset West, Western Cape', lat: -34.0757, lon: 18.8433 },
  { id: 'george', city: 'George', province: 'Western Cape', name: 'George, Western Cape', lat: -33.9648, lon: 22.4617 },
  { id: 'mossel-bay', city: 'Mossel Bay', province: 'Western Cape', name: 'Mossel Bay, Western Cape', lat: -34.1831, lon: 22.146 },
  { id: 'knysna', city: 'Knysna', province: 'Western Cape', name: 'Knysna, Western Cape', lat: -34.0363, lon: 23.0471 },
  { id: 'oudtshoorn', city: 'Oudtshoorn', province: 'Western Cape', name: 'Oudtshoorn, Western Cape', lat: -33.5907, lon: 22.2014 },
  { id: 'worcester', city: 'Worcester', province: 'Western Cape', name: 'Worcester, Western Cape', lat: -33.6465, lon: 19.4485 },
  { id: 'hermanus', city: 'Hermanus', province: 'Western Cape', name: 'Hermanus, Western Cape', lat: -34.4187, lon: 19.2345 },

  // KwaZulu-Natal
  { id: 'durban', city: 'Durban', province: 'KwaZulu-Natal', name: 'Durban, KwaZulu-Natal', lat: -29.8587, lon: 31.0218 },
  { id: 'umlazi', city: 'Umlazi', province: 'KwaZulu-Natal', name: 'Umlazi, KwaZulu-Natal', lat: -29.9692, lon: 30.8926 },
  { id: 'umhlanga', city: 'Umhlanga', province: 'KwaZulu-Natal', name: 'Umhlanga, KwaZulu-Natal', lat: -29.7253, lon: 31.0858 },
  { id: 'pietermaritzburg', city: 'Pietermaritzburg', province: 'KwaZulu-Natal', name: 'Pietermaritzburg, KwaZulu-Natal', lat: -29.6006, lon: 30.3794 },
  { id: 'richards-bay', city: 'Richards Bay', province: 'KwaZulu-Natal', name: 'Richards Bay, KwaZulu-Natal', lat: -28.7807, lon: 32.0383 },
  { id: 'empangeni', city: 'Empangeni', province: 'KwaZulu-Natal', name: 'Empangeni, KwaZulu-Natal', lat: -28.762, lon: 31.8933 },
  { id: 'newcastle', city: 'Newcastle', province: 'KwaZulu-Natal', name: 'Newcastle, KwaZulu-Natal', lat: -27.7579, lon: 29.9318 },
  { id: 'ladysmith', city: 'Ladysmith', province: 'KwaZulu-Natal', name: 'Ladysmith, KwaZulu-Natal', lat: -28.5597, lon: 29.7808 },
  { id: 'port-shepstone', city: 'Port Shepstone', province: 'KwaZulu-Natal', name: 'Port Shepstone, KwaZulu-Natal', lat: -30.7414, lon: 30.455 },
  { id: 'ballito', city: 'Ballito', province: 'KwaZulu-Natal', name: 'Ballito, KwaZulu-Natal', lat: -29.539, lon: 31.2144 },

  // Eastern Cape
  { id: 'gqeberha', city: 'Gqeberha', province: 'Eastern Cape', name: 'Gqeberha, Eastern Cape', lat: -33.9608, lon: 25.6022 },
  { id: 'east-london', city: 'East London', province: 'Eastern Cape', name: 'East London, Eastern Cape', lat: -33.0292, lon: 27.8546 },
  { id: 'mdantsane', city: 'Mdantsane', province: 'Eastern Cape', name: 'Mdantsane, Eastern Cape', lat: -32.9489, lon: 27.7681 },
  { id: 'mthatha', city: 'Mthatha', province: 'Eastern Cape', name: 'Mthatha, Eastern Cape', lat: -31.5889, lon: 28.7844 },
  { id: 'makhanda', city: 'Makhanda', province: 'Eastern Cape', name: 'Makhanda, Eastern Cape', lat: -33.3042, lon: 26.5328 },
  { id: 'kariega', city: 'Kariega', province: 'Eastern Cape', name: 'Kariega, Eastern Cape', lat: -33.7576, lon: 25.3971 },
  { id: 'komani', city: 'Komani', province: 'Eastern Cape', name: 'Komani, Eastern Cape', lat: -31.8976, lon: 26.8753 },
  { id: 'bhisho', city: 'Bhisho', province: 'Eastern Cape', name: 'Bhisho, Eastern Cape', lat: -32.8472, lon: 27.4422 },
  { id: 'butterworth', city: 'Butterworth', province: 'Eastern Cape', name: 'Butterworth, Eastern Cape', lat: -32.3308, lon: 28.1498 },

  // Limpopo
  { id: 'polokwane', city: 'Polokwane', province: 'Limpopo', name: 'Polokwane, Limpopo', lat: -23.9045, lon: 29.4689 },
  { id: 'tzaneen', city: 'Tzaneen', province: 'Limpopo', name: 'Tzaneen, Limpopo', lat: -23.8332, lon: 30.1635 },
  { id: 'thohoyandou', city: 'Thohoyandou', province: 'Limpopo', name: 'Thohoyandou, Limpopo', lat: -22.9456, lon: 30.4849 },
  { id: 'musina', city: 'Musina', province: 'Limpopo', name: 'Musina, Limpopo', lat: -22.3488, lon: 30.0418 },
  { id: 'mokopane', city: 'Mokopane', province: 'Limpopo', name: 'Mokopane, Limpopo', lat: -24.1944, lon: 29.0097 },
  { id: 'lephalale', city: 'Lephalale', province: 'Limpopo', name: 'Lephalale, Limpopo', lat: -23.6665, lon: 27.7448 },
  { id: 'makhado', city: 'Louis Trichardt', province: 'Limpopo', name: 'Louis Trichardt, Limpopo', lat: -23.0439, lon: 29.9032 },
  { id: 'giyani', city: 'Giyani', province: 'Limpopo', name: 'Giyani, Limpopo', lat: -23.3025, lon: 30.7187 },

  // Mpumalanga
  { id: 'mbombela', city: 'Mbombela', province: 'Mpumalanga', name: 'Mbombela, Mpumalanga', lat: -25.4753, lon: 30.9694 },
  { id: 'emalahleni', city: 'eMalahleni', province: 'Mpumalanga', name: 'eMalahleni, Mpumalanga', lat: -25.8728, lon: 29.2553 },
  { id: 'middelburg', city: 'Middelburg', province: 'Mpumalanga', name: 'Middelburg, Mpumalanga', lat: -25.7751, lon: 29.4648 },
  { id: 'secunda', city: 'Secunda', province: 'Mpumalanga', name: 'Secunda, Mpumalanga', lat: -26.55, lon: 29.1667 },
  { id: 'ermelo', city: 'Ermelo', province: 'Mpumalanga', name: 'Ermelo, Mpumalanga', lat: -26.5333, lon: 29.9833 },
  { id: 'standerton', city: 'Standerton', province: 'Mpumalanga', name: 'Standerton, Mpumalanga', lat: -26.9337, lon: 29.2415 },

  // Free State
  { id: 'bloemfontein', city: 'Bloemfontein', province: 'Free State', name: 'Bloemfontein, Free State', lat: -29.0852, lon: 26.1596 },
  { id: 'welkom', city: 'Welkom', province: 'Free State', name: 'Welkom, Free State', lat: -27.9774, lon: 26.7351 },
  { id: 'bethlehem', city: 'Bethlehem', province: 'Free State', name: 'Bethlehem, Free State', lat: -28.2308, lon: 28.3071 },
  { id: 'kroonstad', city: 'Kroonstad', province: 'Free State', name: 'Kroonstad, Free State', lat: -27.6504, lon: 27.2349 },
  { id: 'sasolburg', city: 'Sasolburg', province: 'Free State', name: 'Sasolburg, Free State', lat: -26.8136, lon: 27.8169 },
  { id: 'phuthaditjhaba', city: 'Phuthaditjhaba', province: 'Free State', name: 'Phuthaditjhaba, Free State', lat: -28.5242, lon: 28.8158 },

  // North West
  { id: 'mahikeng', city: 'Mahikeng', province: 'North West', name: 'Mahikeng, North West', lat: -25.8652, lon: 25.6442 },
  { id: 'rustenburg', city: 'Rustenburg', province: 'North West', name: 'Rustenburg, North West', lat: -25.6672, lon: 27.2421 },
  { id: 'klerksdorp', city: 'Klerksdorp', province: 'North West', name: 'Klerksdorp, North West', lat: -26.8521, lon: 26.6667 },
  { id: 'potchefstroom', city: 'Potchefstroom', province: 'North West', name: 'Potchefstroom, North West', lat: -26.7167, lon: 27.1 },
  { id: 'brits', city: 'Brits', province: 'North West', name: 'Brits, North West', lat: -25.6347, lon: 27.7802 },
  { id: 'hartbeespoort', city: 'Hartbeespoort', province: 'North West', name: 'Hartbeespoort, North West', lat: -25.7322, lon: 27.8548 },

  // Northern Cape
  { id: 'kimberley', city: 'Kimberley', province: 'Northern Cape', name: 'Kimberley, Northern Cape', lat: -28.7282, lon: 24.7499 },
  { id: 'upington', city: 'Upington', province: 'Northern Cape', name: 'Upington, Northern Cape', lat: -28.4478, lon: 21.2561 },
  { id: 'springbok', city: 'Springbok', province: 'Northern Cape', name: 'Springbok, Northern Cape', lat: -29.6643, lon: 17.8865 },
  { id: 'kuruman', city: 'Kuruman', province: 'Northern Cape', name: 'Kuruman, Northern Cape', lat: -27.4524, lon: 23.4325 },
  { id: 'de-aar', city: 'De Aar', province: 'Northern Cape', name: 'De Aar, Northern Cape', lat: -30.6497, lon: 24.0123 },
  { id: 'sutherland', city: 'Sutherland', province: 'Northern Cape', name: 'Sutherland, Northern Cape', lat: -32.3967, lon: 20.6606 },
];

// Geographic coordinates for South Africa's 9 provinces (used to query Open-Meteo live weather; no static weather values).
export const SA_PROVINCE_HUBS = [
  { city: 'Johannesburg', province: 'Gauteng', lat: -26.2041, lon: 28.0473 },
  { city: 'Mdantsane', province: 'Eastern Cape', lat: -32.9489, lon: 27.7681 },
  { city: 'Durban', province: 'KwaZulu-Natal', lat: -29.8587, lon: 31.0218 },
  { city: 'Cape Town', province: 'Western Cape', lat: -33.9249, lon: 18.4241 },
  { city: 'Upington', province: 'Northern Cape', lat: -28.4478, lon: 21.2561 },
  { city: 'Polokwane', province: 'Limpopo', lat: -23.9045, lon: 29.4689 },
  { city: 'Mbombela', province: 'Mpumalanga', lat: -25.4753, lon: 30.9694 },
  { city: 'Bloemfontein', province: 'Free State', lat: -29.0852, lon: 26.1596 },
  { city: 'Mahikeng', province: 'North West', lat: -25.8652, lon: 25.6442 },
];

export const WEATHER_RANGES = {
  heatwave: {
    id: 'heatwave',
    label: 'Extreme heat',
    badge: 'EXTREME HEAT',
    badgeBg: '#F49E2A',
    badgeText: '#1A2419',
    headline: 'It’s very hot there today. A good day to check up on them.',
    precautionLine: 'Sip water every hour and rest in the coolest room from 12 to 4.',
  },
  storm: {
    id: 'storm',
    label: 'Flooding',
    badge: 'FLOOD & STORM',
    badgeBg: '#46A3C7',
    badgeText: '#FFFFFF',
    headline: 'Heavy rain and storms are forecast there today. Worth checking they’re indoors.',
    precautionLine: 'Stay indoors away from windows and never cross flooded roads.',
  },
  wind_fire: {
    id: 'wind_fire',
    label: 'Strong wind',
    badge: 'STRONG WIND',
    badgeBg: '#D48A3B',
    badgeText: '#FFFFFF',
    headline: 'Strong gusts are sweeping through today. A quick check-in goes a long way.',
    precautionLine: 'Secure loose yard items, avoid open fires, and watch for downed lines.',
  },
  cold: {
    id: 'cold',
    label: 'Cold front',
    badge: 'COLD FRONT',
    badgeBg: '#78A7C7',
    badgeText: '#11221A',
    headline: 'A sharp cold drop is hitting their area today. Check that they’re keeping warm.',
    precautionLine: 'Dress in warm layers and ventilate rooms if using fuel or gas heaters.',
  },
  warm: {
    id: 'warm',
    label: 'Warm & sunny',
    badge: 'WARM & SUNNY',
    badgeBg: '#F49E2A',
    badgeText: '#1A2419',
    headline: 'It’s warm and sunny there today. Send a quick water reminder.',
    precautionLine: 'Carry water, wear a hat, and stick to shade around midday.',
  },
};

export const SA_LANGUAGES = [
  { code: 'xh', name: 'isiXhosa', greeting: 'Molo', closing: 'Love you.' },
  { code: 'en', name: 'English', greeting: 'Hey', closing: 'Thinking of you.' },
  { code: 'zu', name: 'isiZulu', greeting: 'Sawubona', closing: 'Ngikuthanda kakhulu.' },
  { code: 'st', name: 'Sesotho', greeting: 'Dumela', closing: 'Ke a o rata.' },
  { code: 'tn', name: 'Setswana', greeting: 'Dumela', closing: 'Ke a go rata.' },
  { code: 'af', name: 'Afrikaans', greeting: 'Hallo', closing: 'Pas jouself op.' },
  { code: 'nso', name: 'Sepedi', greeting: 'Thobela', closing: 'Ke a go rata.' },
  { code: 'ts', name: 'Xitsonga', greeting: 'Avuxeni', closing: 'Ndza ku rhandza.' },
  { code: 've', name: 'Tshivenda', greeting: 'Ndaa', closing: 'Ndi a ni funa.' },
  { code: 'ss', name: 'siSwati', greeting: 'Sawubona', closing: 'Ngiyakutsandza.' },
  { code: 'nr', name: 'isiNdebele', greeting: 'Lotjhani', closing: 'Ngiyakuthanda.' },
];
