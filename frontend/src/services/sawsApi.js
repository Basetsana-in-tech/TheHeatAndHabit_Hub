import { SA_CITIES_COORDS, SA_PROVINCE_HUBS, WEATHER_RANGES } from '../data/sawsData';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

let cachedOverview = null;
let cachedOverviewAt = 0;

/**
 * Classify live weather measurements into SAWS-aligned safety warning ranges.
 */
export function classifyWeatherRange({
  temp = 25,
  peakTemp = 25,
  rainPct = 0,
  precipitation = 0,
  windKmh = 10,
  weatherCode = 0,
}) {
  const stormCodes = new Set([63, 65, 67, 80, 81, 82, 95, 96, 99]);
  if (stormCodes.has(weatherCode) || rainPct >= 65 || precipitation >= 3) {
    return 'storm';
  }
  if (temp <= 13 && peakTemp <= 16) {
    return 'cold';
  }
  if (windKmh >= 36) {
    return 'wind_fire';
  }
  if (peakTemp >= 33 || temp >= 32) {
    return 'heatwave';
  }
  return 'warm';
}

function formatHour12(hour24) {
  if (hour24 === 0) return '12am';
  if (hour24 === 12) return '12pm';
  return hour24 > 12 ? `${hour24 - 12}pm` : `${hour24}am`;
}

function buildDetailLine({
  rangeId,
  peakTemp,
  peakHourLabel,
  noonTemp,
  minTemp,
  rainPct,
  windKmh,
}) {
  const highStr = `High ${peakTemp}° around ${peakHourLabel}`;
  if (rangeId === 'heatwave' || rangeId === 'warm') {
    const noonPart =
      typeof noonTemp === 'number' && noonTemp >= 26
        ? `${noonTemp}° by 12pm · hottest 12–4pm`
        : 'hottest 12–4pm';
    return `${highStr} · ${noonPart}`;
  }
  if (rangeId === 'storm') {
    return `${highStr} · ${rainPct}% rain · ${windKmh} km/h wind`;
  }
  if (rangeId === 'wind_fire') {
    return `${highStr} · ${windKmh} km/h wind · keep clear of sparks`;
  }
  return `${highStr} · low ${minTemp ?? peakTemp}° tonight`;
}

function matchLocalSaCoords(query) {
  const clean = (query || '').trim().toLowerCase();
  if (!clean) return [];
  const primary = clean.split(',')[0].trim();
  return SA_CITIES_COORDS.filter(
    (c) =>
      c.name.toLowerCase() === clean ||
      c.city.toLowerCase() === primary ||
      c.city.toLowerCase().includes(primary) ||
      c.province.toLowerCase().includes(primary)
  );
}

/**
 * Queries Open-Meteo's free Geocoding API (matching ?name=...&count=10&format=json)
 * and prioritizes South African (ZA) matches alongside SA_CITIES_COORDS.
 */
export async function searchLocationsOpenMeteo(query) {
  const clean = (query || '').trim();
  if (!clean) return SA_CITIES_COORDS;

  const parts = clean.split(',').map((p) => p.trim()).filter(Boolean);
  const placeQuery = parts[0] || clean;
  const regionHint = (parts[1] || '').toLowerCase();

  const localHits = matchLocalSaCoords(clean);
  let apiHits = [];

  try {
    const res = await fetch(
      `${GEO_URL}?name=${encodeURIComponent(placeQuery)}&count=10&format=json`
    );
    if (res.ok) {
      const json = await res.json();
      const raw = json?.results || [];
      // Sort South African (ZA) results first, plus any province match
      raw.sort((a, b) => {
        const aZa = a.country_code === 'ZA' ? 2 : 0;
        const bZa = b.country_code === 'ZA' ? 2 : 0;
        const aProv = regionHint && (a.admin1 || '').toLowerCase().includes(regionHint) ? 1 : 0;
        const bProv = regionHint && (b.admin1 || '').toLowerCase().includes(regionHint) ? 1 : 0;
        return (bZa + bProv) - (aZa + aProv);
      });

      apiHits = raw.map((r) => {
        const region = r.admin1 || r.country || 'South Africa';
        return {
          id: `om_${r.id || `${r.latitude},${r.longitude}`}`,
          city: r.name,
          province: region,
          country: r.country || 'South Africa',
          name: region && region !== r.name ? `${r.name}, ${region}` : r.name,
          lat: r.latitude,
          lon: r.longitude,
        };
      });
    }
  } catch {
    // Use local coordinate matches cleanly if geocoding fails
  }

  // Merge local SA coordinates + Open-Meteo geocoding results without duplicates
  const seen = new Set();
  const merged = [];
  [...localHits, ...apiHits].forEach((item) => {
    const key = `${item.city.toLowerCase()}|${item.province.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  });
  return merged;
}

function normalizeOpenMeteoForecast(loc, data) {
  const cur = data.current || {};
  const hourlyTimes = data.hourly?.time || [];
  const hourlyTemps = data.hourly?.temperature_2m || [];
  const hourlyRain = data.hourly?.precipitation_probability || [];
  const hourlyWind = data.hourly?.wind_speed_10m || [];
  const dailyMax = data.daily?.temperature_2m_max?.[0];
  const dailyMin = data.daily?.temperature_2m_min?.[0];

  const temp = Math.round(cur.temperature_2m ?? 25);
  let rawMax = -999;
  let peakHour24 = 14;
  let noonTemp = null;

  hourlyTemps.forEach((t, idx) => {
    if (typeof t !== 'number') return;
    const iso = hourlyTimes[idx];
    const parsedHour = iso ? Number(iso.slice(11, 13)) : idx;
    if (parsedHour === 12) noonTemp = Math.round(t);
    if (t > rawMax) {
      rawMax = t;
      peakHour24 = Number.isFinite(parsedHour) ? parsedHour : idx;
    }
  });

  const peakTemp = Math.round(
    Math.max(
      typeof dailyMax === 'number' ? dailyMax : -999,
      rawMax > -999 ? rawMax : temp
    )
  );
  const minTemp = typeof dailyMin === 'number' ? Math.round(dailyMin) : temp;
  const peakHourLabel = formatHour12(peakHour24);

  const maxRain = hourlyRain.length ? Math.max(...hourlyRain) : 0;
  const maxWind = hourlyWind.length ? Math.max(...hourlyWind) : (cur.wind_speed_10m ?? 0);
  const rainPct = Math.round(maxRain);
  const windKmh = Math.round(Math.max(cur.wind_speed_10m ?? 0, maxWind));
  const humidity = Math.round(cur.relative_humidity_2m ?? 50);

  const weatherRangeId = classifyWeatherRange({
    temp,
    peakTemp,
    rainPct,
    precipitation: cur.precipitation ?? 0,
    windKmh,
    weatherCode: cur.weather_code ?? 0,
  });
  const range = WEATHER_RANGES[weatherRangeId];

  return {
    cityName: loc.name,
    city: loc.city,
    province: loc.province,
    lat: loc.lat,
    lon: loc.lon,
    temp,
    humidity,
    peakTemp,
    peakHourLabel,
    noonTemp,
    minTemp,
    rainPct,
    windKmh,
    weatherRangeId,
    badge: range.badge,
    headline: range.headline,
    detailLine: buildDetailLine({
      rangeId: weatherRangeId,
      peakTemp,
      peakHourLabel,
      noonTemp,
      minTemp,
      rainPct,
      windKmh,
    }),
    isLive: true,
    sourceLabel: 'Open-Meteo Live Weather',
  };
}

/**
 * Fetches live Open-Meteo weather for a location string or geocoded location object.
 */
export async function fetchSawsCityWeather(locationInput) {
  let target =
    typeof locationInput === 'object' && locationInput?.lat != null
      ? locationInput
      : null;

  if (!target) {
    const query = (typeof locationInput === 'string' ? locationInput : '').trim();
    if (!query) {
      return { error: 'Please select or enter a city.' };
    }
    const matches = await searchLocationsOpenMeteo(query);
    if (!matches.length) {
      return { error: 'Location not found! Try picking a city from the dropdown.' };
    }
    target = matches[0];
  }

  const url =
    `${FORECAST_URL}?latitude=${target.lat}&longitude=${target.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) {
    return { error: 'Could not reach live weather right now. Try again.' };
  }
  const data = await res.json();
  return normalizeOpenMeteoForecast(target, data);
}

/**
 * Queries all 9 South African province hubs in one Open-Meteo batch request.
 */
export async function fetchSouthAfricaLiveOverview() {
  if (cachedOverview && Date.now() - cachedOverviewAt < 5 * 60 * 1000) {
    return cachedOverview;
  }

  const lats = SA_PROVINCE_HUBS.map((h) => h.lat).join(',');
  const lons = SA_PROVINCE_HUBS.map((h) => h.lon).join(',');

  const url =
    `${FORECAST_URL}?latitude=${lats}&longitude=${lons}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=Africa%2FJohannesburg`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Overview fetch failed');
  const payload = await res.json();
  const list = Array.isArray(payload) ? payload : [payload];

  const enriched = SA_PROVINCE_HUBS.map((hub, idx) => {
    const forecast = normalizeOpenMeteoForecast(
      { ...hub, name: `${hub.city}, ${hub.province}` },
      list[idx] || {}
    );
    let score = 10 + forecast.peakTemp;
    if (forecast.weatherRangeId === 'storm') score = 200 + forecast.rainPct;
    else if (forecast.weatherRangeId === 'heatwave') score = 150 + forecast.peakTemp;
    else if (forecast.weatherRangeId === 'wind_fire') score = 100 + forecast.windKmh;
    else if (forecast.weatherRangeId === 'cold') score = 90 + (20 - forecast.temp);

    return { ...forecast, score };
  });

  enriched.sort((a, b) => b.score - a.score);

  const overview = {
    topUrgent: enriched.slice(0, 3),
    provinceAlerts: enriched.slice(0, 3).map((item) => ({
      id: item.province.toLowerCase().replace(/\s+/g, '-'),
      region: item.province,
      cityObj: item,
      rangeId: item.weatherRangeId,
      label: WEATHER_RANGES[item.weatherRangeId]?.label || 'Warm & sunny',
    })),
  };

  cachedOverview = overview;
  cachedOverviewAt = Date.now();
  return overview;
}
