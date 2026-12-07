import { SA_CITIES_COORDS, SA_PROVINCE_HUBS, WEATHER_RANGES } from '../data/sawsData';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const MET_NO_DIRECT_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';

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
  totalRainMm = 0,
  windKmh = 10,
  weatherCode = 0,
  hasStormSymbol = false,
}) {
  const stormCodes = new Set([63, 65, 67, 81, 82, 95, 96, 99]);
  if (
    hasStormSymbol ||
    stormCodes.has(weatherCode) ||
    precipitation >= 2 ||
    totalRainMm >= 5 ||
    (rainPct >= 75 && totalRainMm >= 2)
  ) {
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

function getJohannesburgDateAndHour(isoTimestamp) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(new Date(isoTimestamp));
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return {
      dateStr: `${map.year}-${map.month}-${map.day}`,
      hour: Number(map.hour) % 24,
    };
  } catch {
    return { dateStr: '', hour: 12 };
  }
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
  isTomorrowPeak = false,
  temp,
  noonTemp,
  minTemp,
  rainPct,
  totalRainMm = 0,
  windKmh,
}) {
  const dayPrefix = isTomorrowPeak ? 'Tomorrow high' : 'High';
  const highStr = `${dayPrefix} ${peakTemp}° around ${peakHourLabel}`;
  if (rangeId === 'heatwave' || rangeId === 'warm') {
    if (isTomorrowPeak && typeof temp === 'number') {
      return `Now ${temp}° · ${highStr}`;
    }
    const noonPart =
      typeof noonTemp === 'number' && noonTemp >= 26
        ? `${noonTemp}° by 12pm · hottest 12–4pm`
        : 'hottest 12–4pm';
    return `${highStr} · ${noonPart}`;
  }
  if (rangeId === 'storm') {
    const rainPart =
      totalRainMm >= 1
        ? `${Math.round(totalRainMm)} mm rain expected`
        : `${rainPct}% heavy rain`;
    return `${highStr} · ${rainPart} · ${windKmh} km/h wind`;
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

function normalizeMetNoForecast(loc, data) {
  const series = data?.properties?.timeseries || [];
  if (!series.length) return null;

  const nowMs = Date.now();
  const upcoming = series.filter((entry) => {
    const ts = new Date(entry.time).getTime();
    return ts >= nowMs - 45 * 60 * 1000 && ts <= nowMs + 24 * 60 * 60 * 1000;
  });
  const window24h = upcoming.length ? upcoming : series.slice(0, 24);
  const next12h = window24h.slice(0, 12);

  const curEntry = window24h[0];
  const cur = curEntry?.data?.instant?.details || {};
  const todayDateStr = getJohannesburgDateAndHour(
    curEntry?.time || new Date().toISOString()
  ).dateStr;
  const temp = Math.round(cur.air_temperature ?? 24);
  const humidity = Math.round(cur.relative_humidity ?? 50);

  let rawMax = -999;
  let rawMin = 999;
  let peakHour24 = 14;
  let peakDateStr = todayDateStr;
  let noonTemp = null;

  window24h.forEach((entry) => {
    const t = entry?.data?.instant?.details?.air_temperature;
    if (typeof t !== 'number') return;
    const { dateStr, hour: h } = getJohannesburgDateAndHour(entry.time);
    if (h === 12 && noonTemp === null) noonTemp = Math.round(t);
    if (t > rawMax) {
      rawMax = t;
      peakHour24 = h;
      peakDateStr = dateStr;
    }
    if (t < rawMin) {
      rawMin = t;
    }
  });

  const isTomorrowPeak = Boolean(todayDateStr && peakDateStr && peakDateStr !== todayDateStr);

  let maxHourlyMm = 0;
  let totalRainMm = 0;
  let maxWindMs = cur.wind_speed ?? 0;
  let hasStormSymbol = false;

  next12h.forEach((entry) => {
    const w = entry?.data?.instant?.details?.wind_speed;
    if (typeof w === 'number' && w > maxWindMs) maxWindMs = w;
    const next1h = entry?.data?.next_1_hours;
    const mm = next1h?.details?.precipitation_amount ?? 0;
    const sym = next1h?.summary?.symbol_code || '';
    if (mm > maxHourlyMm) maxHourlyMm = mm;
    totalRainMm += mm;
    if (sym.includes('heavyrain') || sym.includes('thunder')) {
      hasStormSymbol = true;
    }
  });

  const peakTemp = Math.round(rawMax > -999 ? rawMax : temp);
  const minTemp = Math.round(rawMin < 999 ? rawMin : temp);
  const peakHourLabel = formatHour12(peakHour24);
  const windKmh = Math.round(maxWindMs * 3.6);
  const rainPct = totalRainMm >= 2 ? 75 : totalRainMm >= 0.5 ? 35 : 0;

  const weatherRangeId = classifyWeatherRange({
    temp,
    peakTemp,
    rainPct,
    precipitation: maxHourlyMm,
    totalRainMm,
    windKmh,
    hasStormSymbol,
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
      isTomorrowPeak,
      temp,
      noonTemp,
      minTemp,
      rainPct,
      totalRainMm,
      windKmh,
    }),
    isLive: true,
    sourceLabel: 'MET Norway (Yr) Live',
  };
}

function normalizeOpenMeteoForecast(loc, data) {
  const cur = data.current || {};
  const hourlyTimes = data.hourly?.time || [];
  const hourlyTemps = data.hourly?.temperature_2m || [];
  const hourlyRainProb = data.hourly?.precipitation_probability || [];
  const hourlyRainMm = data.hourly?.precipitation || [];
  const hourlyWind = data.hourly?.wind_speed_10m || [];
  const hourlyCodes = data.hourly?.weather_code || [];

  const curTimePrefix = typeof cur.time === 'string' ? cur.time.slice(0, 13) : '';
  let startIdx = curTimePrefix
    ? hourlyTimes.findIndex((t) => t.slice(0, 13) >= curTimePrefix)
    : 0;
  if (startIdx < 0) startIdx = 0;

  const endIdx24 = Math.min(hourlyTimes.length, startIdx + 24);
  const endIdx12 = Math.min(hourlyTimes.length, startIdx + 12);

  const temp = Math.round(cur.temperature_2m ?? 25);
  let rawMax = -999;
  let rawMin = 999;
  let peakHour24 = 14;
  let peakDateStr = '';
  let noonTemp = null;

  for (let idx = startIdx; idx < endIdx24; idx += 1) {
    const t = hourlyTemps[idx];
    if (typeof t !== 'number') continue;
    const iso = hourlyTimes[idx];
    const parsedHour = iso ? Number(iso.slice(11, 13)) : idx % 24;
    if (parsedHour === 12 && noonTemp === null) noonTemp = Math.round(t);
    if (t > rawMax) {
      rawMax = t;
      peakHour24 = Number.isFinite(parsedHour) ? parsedHour : 14;
      peakDateStr = iso ? iso.slice(0, 10) : '';
    }
    if (t < rawMin) {
      rawMin = t;
    }
  }

  const todayDateStr = curTimePrefix.slice(0, 10);
  const isTomorrowPeak = Boolean(todayDateStr && peakDateStr && peakDateStr !== todayDateStr);

  let maxRainProb = 0;
  let maxHourlyMm = cur.precipitation ?? 0;
  let totalRainMm = 0;
  let maxWind = cur.wind_speed_10m ?? 0;
  let severeCode = cur.weather_code ?? 0;
  const stormCodes = new Set([63, 65, 67, 81, 82, 95, 96, 99]);

  for (let idx = startIdx; idx < endIdx12; idx += 1) {
    const p = hourlyRainProb[idx] ?? 0;
    const mm = hourlyRainMm[idx] ?? 0;
    const w = hourlyWind[idx] ?? 0;
    const c = hourlyCodes[idx] ?? 0;
    if (p > maxRainProb) maxRainProb = p;
    if (mm > maxHourlyMm) maxHourlyMm = mm;
    totalRainMm += mm;
    if (w > maxWind) maxWind = w;
    if (stormCodes.has(c)) severeCode = c;
  }

  const peakTemp = Math.round(rawMax > -999 ? rawMax : temp);
  const minTemp = Math.round(rawMin < 999 ? rawMin : temp);
  const peakHourLabel = formatHour12(peakHour24);
  const rainPct = Math.round(maxRainProb);
  const windKmh = Math.round(maxWind);
  const humidity = Math.round(cur.relative_humidity_2m ?? 50);

  const weatherRangeId = classifyWeatherRange({
    temp,
    peakTemp,
    rainPct,
    precipitation: maxHourlyMm,
    totalRainMm,
    windKmh,
    weatherCode: severeCode,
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
      isTomorrowPeak,
      temp,
      noonTemp,
      minTemp,
      rainPct,
      totalRainMm,
      windKmh,
    }),
    isLive: true,
    sourceLabel: 'Open-Meteo Live Weather',
  };
}

async function fetchMetNoForecast(target) {
  try {
    const apiRes = await fetch(
      `/api/weather?lat=${encodeURIComponent(target.lat)}&lon=${encodeURIComponent(target.lon)}`
    );
    if (apiRes.ok) {
      const json = await apiRes.json();
      const parsed = normalizeMetNoForecast(target, json);
      if (parsed) return parsed;
    }
  } catch {
    // Fall back to direct CORS-enabled MET Norway endpoint if backend proxy isn't active
  }

  try {
    const directRes = await fetch(
      `${MET_NO_DIRECT_URL}?lat=${target.lat.toFixed(4)}&lon=${target.lon.toFixed(4)}`
    );
    if (directRes.ok) {
      const json = await directRes.json();
      const parsed = normalizeMetNoForecast(target, json);
      if (parsed) return parsed;
    }
  } catch {
    // Fall through to Open-Meteo
  }

  return null;
}

/**
 * Fetches live weather (MET Norway / Yr primary for SA accuracy, Open-Meteo fallback).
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

  const metForecast = await fetchMetNoForecast(target);
  if (metForecast) {
    return metForecast;
  }

  const url =
    `${FORECAST_URL}?latitude=${target.lat}&longitude=${target.lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m` +
    `&forecast_days=2&timezone=Africa%2FJohannesburg`;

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
    `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m` +
    `&forecast_days=2&timezone=Africa%2FJohannesburg`;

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
