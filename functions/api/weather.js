import { handleWeather } from '../../backend/routes/weather.js';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const out = await handleWeather({
    lat: url.searchParams.get('lat'),
    lon: url.searchParams.get('lon'),
  });

  return new Response(JSON.stringify(out.body), {
    status: out.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=600',
    },
  });
}
