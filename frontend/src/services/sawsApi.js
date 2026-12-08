import { SA_CITIES_COORDS, SA_PROVINCE_HUBS, WEATHER_RANGES } from '../data/sawsData';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const MET_NO_DIRECT_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';

let cachedOverview = null;
let cachedOverviewAt = 0;

/**
 * Classify live weather measurements into SAWS / SAMRC / SA NDoH aligned alert levels.
 * Heat thresholds: <31 normal (Green), 31-32.9 watch (Yellow), 33-34.9 alert (Orange), >=35 emergency (Red).
 * Rain thresholds: <2mm/12h dry/trace (no flood/rain alert), 2-9.9mm showers (Yellow),
 * 10-24.9mm heavy storm (Orange), >=25mm or >=15mm/h deluge flash flood risk (Red).
 */
export function classifyWeatherRange({
  temp = 25,
  peakTemp = 25,
  precipitation = 0,
  totalRainMm = 0,
  windKmh = 10,
  weatherCode = 0,
  metSymbol = '',
}) {
  const sym = (metSymbol || '').toLowerCase();
  const severeDelugeCodes = new Set([65, 82, 96, 99]);
  const heavyStormCodes = new Set([63, 81, 95]);
  const moderateRainCodes = new Set([61, 80, 67]);

  const hasSevereSymbol = sym.includes('heavyrainandthunder') || sym.includes('heavyrainshowersandthunder') || sym.includes('heavyrain');
  const hasModerateRainSymbol = sym.includes('rain') && !sym.includes('lightrain');

  if (
    totalRainMm >= 25 ||
    precipitation >= 15 ||
    ((severeDelugeCodes.has(weatherCode) || hasSevereSymbol) && totalRainMm >= 12)
  ) {
    return 'flood_emergency';
  }

  if (
    totalRainMm >= 10 ||
    precipitation >= 5 ||
    ((heavyStormCodes.has(weatherCode) || sym.includes('thunder')) && totalRainMm >= 4)
  ) {
    return 'storm_alert';
  }

  if (
    totalRainMm >= 2 ||
    precipitation >= 1.5 ||
    ((moderateRainCodes.has(weatherCode) || hasModerateRainSymbol) && totalRainMm >= 1)
  ) {
    return 'rain_watch';
  }

  if (peakTemp >= 35 || temp >= 35) {
    return 'heat_emergency';
  }
  if (peakTemp >= 33 || temp >= 33) {
    return 'heat_alert';
  }
  if (peakTemp >= 31 || temp >= 31) {
    return 'heat_watch';
  }

  if (temp <= 13 && peakTemp <= 16) {
    return 'cold';
  }
  if (windKmh >= 36) {
    return 'wind_fire';
  }
  return 'normal';
}

function describeMetSymbol(symbolCode = '') {
  const sym = symbolCode.toLowerCase();
  if (!sym) return 'Mostly clear';
  if (sym.includes('thunder')) return 'Thunderstorms';
  if (sym.includes('heavyrain')) return 'Heavy rain';
  if (sym.includes('lightrain')) return 'Light rain';
  if (sym.includes('rain')) return 'Rain showers';
  if (sym.includes('cloudy')) return 'Overcast';
  if (sym.includes('partlycloudy')) return 'Partly cloudy';
  if (sym.includes('fair')) return 'Mostly sunny';
  if (sym.includes('clearsky')) return 'Clear & sunny';
  return 'Mostly clear';
}

function describeWmoCode(code = 0) {
  if (code === 0) return 'Clear & sunny';
  if (code === 1) return 'Mostly sunny';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code === 61 || code === 80) return 'Rain showers';
  if (code === 63 || code === 81) return 'Moderate rain';
  if (code === 65 || code === 82) return 'Heavy downpour';
  if (code >= 95) return 'Thunderstorms';
  return 'Mostly clear';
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
  const highStr = `${dayPrefix} ${peakTemp}° (${peakHourLabel})`;

  if (rangeId === 'flood_emergency' || rangeId === 'storm_alert' || rangeId === 'rain_watch') {
    const rainStr =
      totalRainMm >= 1
        ? `${totalRainMm.toFixed(totalRainMm < 10 ? 1 : 0)} mm expected`
        : `${rainPct}% rain chance`;
    return `${highStr} · ${rainStr} · ${windKmh} km/h wind`;
  }
  if (rangeId === 'heat_emergency' || rangeId === 'heat_alert' || rangeId === 'heat_watch') {
    if (isTomorrowPeak && typeof temp === 'number') {
      return `Now ${temp}° · ${highStr} · Low ${minTemp ?? peakTemp}°`;
    }
    const noonPart =
      typeof noonTemp === 'number' && noonTemp >= 28 ? ` · ${noonTemp}° by noon` : '';
    return `${highStr} · Low ${minTemp ?? peakTemp}°${noonPart}`;
  }
  if (rangeId === 'wind_fire') {
    return `${highStr} · ${windKmh} km/h gusts · Low ${minTemp ?? peakTemp}°`;
  }
  return `${highStr} · Low ${minTemp ?? peakTemp}° · ${windKmh} km/h wind`;
}

function buildNormalizedForecast({
  loc,
  temp,
  humidity,
  peakTemp,
  minTemp,
  peakHourLabel,
  noonTemp,
  isTomorrowPeak,
  rainPct,
  totalRainMm,
  maxHourlyMm,
  windKmh,
  weatherCode = 0,
  metSymbol = '',
  sourceLabel,
}) {
  const weatherRangeId = classifyWeatherRange({
    temp,
    peakTemp,
    precipitation: maxHourlyMm,
    totalRainMm,
    windKmh,
    weatherCode,
    metSymbol,
  });
  const range = WEATHER_RANGES[weatherRangeId] || WEATHER_RANGES.normal;
  const conditionText = metSymbol
    ? describeMetSymbol(metSymbol)
    : describeWmoCode(weatherCode);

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
    rainMm: Number(totalRainMm.toFixed(1)),
    windKmh,
    conditionText,
    alertLevel: range.alertLevel,
    weatherRangeId,
    badge: range.badge,
    headline: range.headline,
    precautionLine: range.precautionLine,
    adviceSteps: range.adviceSteps || [],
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
    sourceLabel,
  };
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
  let strongSymbol = '';
  const currentSymbol = curEntry?.data?.next_1_hours?.summary?.symbol_code || '';

  next12h.forEach((entry) => {
    const w = entry?.data?.instant?.details?.wind_speed;
    if (typeof w === 'number' && w > maxWindMs) maxWindMs = w;
    const next1h = entry?.data?.next_1_hours;
    const mm = next1h?.details?.precipitation_amount ?? 0;
    const sym = next1h?.summary?.symbol_code || '';
    if (mm > maxHourlyMm) maxHourlyMm = mm;
    totalRainMm += mm;
    if (sym.includes('thunder') || sym.includes('heavyrain')) {
      strongSymbol = sym;
    } else if (!strongSymbol && mm >= 1 && sym.includes('rain')) {
      strongSymbol = sym;
    }
  });

  const peakTemp = Math.round(rawMax > -999 ? rawMax : temp);
  const minTemp = Math.round(rawMin < 999 ? rawMin : temp);
  const peakHourLabel = formatHour12(peakHour24);
  const windKmh = Math.round(maxWindMs * 3.6);
  const rainPct =
    totalRainMm >= 10
      ? 85
      : totalRainMm >= 2
      ? 55
      : totalRainMm >= 0.3
      ? 20
      : 0;

  return buildNormalizedForecast({
    loc,
    temp,
    humidity,
    peakTemp,
    minTemp,
    peakHourLabel,
    noonTemp,
    isTomorrowPeak,
    rainPct,
    totalRainMm,
    maxHourlyMm,
    windKmh,
    metSymbol: strongSymbol || currentSymbol,
    sourceLabel: 'MET Norway (Yr) Live',
  });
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
  const currentCode = cur.weather_code ?? 0;
  const heavyCodes = new Set([63, 65, 81, 82, 95, 96, 99]);

  for (let idx = startIdx; idx < endIdx12; idx += 1) {
    const p = hourlyRainProb[idx] ?? 0;
    const mm = hourlyRainMm[idx] ?? 0;
    const w = hourlyWind[idx] ?? 0;
    const c = hourlyCodes[idx] ?? 0;
    if (p > maxRainProb) maxRainProb = p;
    if (mm > maxHourlyMm) maxHourlyMm = mm;
    totalRainMm += mm;
    if (w > maxWind) maxWind = w;
    if (heavyCodes.has(c) && (mm >= 0.5 || !heavyCodes.has(severeCode))) {
      severeCode = c;
    }
  }

  const peakTemp = Math.round(rawMax > -999 ? rawMax : temp);
  const minTemp = Math.round(rawMin < 999 ? rawMin : temp);
  const peakHourLabel = formatHour12(peakHour24);
  const rainPct = Math.round(maxRainProb);
  const windKmh = Math.round(maxWind);
  const humidity = Math.round(cur.relative_humidity_2m ?? 50);

  return buildNormalizedForecast({
    loc,
    temp,
    humidity,
    peakTemp,
    minTemp,
    peakHourLabel,
    noonTemp,
    isTomorrowPeak,
    rainPct,
    totalRainMm,
    maxHourlyMm,
    windKmh,
    weatherCode: heavyCodes.has(severeCode) ? severeCode : currentCode,
    sourceLabel: 'Open-Meteo Live Weather',
  });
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
    let score = forecast.peakTemp;
    if (forecast.weatherRangeId === 'flood_emergency' || forecast.weatherRangeId === 'heat_emergency') {
      score = 400 + forecast.peakTemp + forecast.rainMm;
    } else if (
      forecast.weatherRangeId === 'storm_alert' ||
      forecast.weatherRangeId === 'heat_alert' ||
      forecast.weatherRangeId === 'wind_fire'
    ) {
      score = 300 + forecast.peakTemp + forecast.rainMm;
    } else if (
      forecast.weatherRangeId === 'heat_watch' ||
      forecast.weatherRangeId === 'rain_watch' ||
      forecast.weatherRangeId === 'cold'
    ) {
      score = 200 + forecast.peakTemp;
    }

    return { ...forecast, score };
  });

  enriched.sort((a, b) => b.score - a.score);
  const realAlerts = enriched.filter((item) => item.weatherRangeId !== 'normal');

  const overview = {
    topUrgent: realAlerts.slice(0, 3),
    provinceAlerts: enriched.slice(0, 3).map((item) => ({
      id: item.province.toLowerCase().replace(/\s+/g, '-'),
      region: item.province,
      cityObj: item,
      rangeId: item.weatherRangeId,
      alertLevel: item.alertLevel,
      label: WEATHER_RANGES[item.weatherRangeId]?.label || 'Normal',
    })),
  };

  cachedOverview = overview;
  cachedOverviewAt = Date.now();
  return overview;
}
