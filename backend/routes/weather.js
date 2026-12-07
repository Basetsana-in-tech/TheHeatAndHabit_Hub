const MET_NO_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
const USER_AGENT =
  'TheHeatAndHabit-WeatherPal/1.0 (+https://github.com/Basetsana-in-tech/TheHeatAndHabit_Hub)';

/**
 * Fetches live forecast data from MET Norway (Yr.no), which uses high-resolution
 * ECMWF models and offers strong accuracy across South Africa with no API key.
 */
export async function handleWeather(queryParams) {
  const lat = Number(queryParams?.lat);
  const lon = Number(queryParams?.lon);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return { status: 400, body: { error: 'Valid lat and lon are required.' } };
  }

  try {
    const url = `${MET_NO_URL}?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      return { status: res.status, body: { error: 'Upstream weather service error.' } };
    }

    const data = await res.json();
    return { status: 200, body: data };
  } catch {
    return { status: 502, body: { error: 'Failed to reach MET Norway weather service.' } };
  }
}
