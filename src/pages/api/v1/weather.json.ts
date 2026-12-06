import type { APIRoute } from 'astro';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm';

interface WeatherPayload {
  location: string;
  lat: number;
  lon: number;
  kind: WeatherKind;
  label: string;
  tempC: number | null;
  humidity: number | null;
  cloudCover: number | null;
  windKmh: number | null;
  precipitationMm: number | null;
  weatherCode: number | null;
  isDay: boolean;
  updatedAt: string;
  fallback: boolean;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const OPEN_METEO_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-6.3065&longitude=107.3025&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m,cloud_cover,is_day&timezone=Asia%2FJakarta';

function mapWmoWeather(code: number | null, cloudCover: number | null, precip: number | null): { kind: WeatherKind; label: string } {
  if (code === null) {
    return { kind: 'clear', label: 'Cerah' };
  }
  if (code >= 95) {
    return { kind: 'storm', label: 'Hujan Petir' };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (precip ?? 0) >= 0.2) {
    if (code >= 63 || code === 82 || (precip ?? 0) >= 4) {
      return { kind: 'rain', label: 'Hujan Deras' };
    }
    if (code >= 51 && code <= 57) {
      return { kind: 'rain', label: 'Gerimis' };
    }
    return { kind: 'rain', label: 'Hujan Ringan' };
  }
  if (code === 2 || code === 3 || code === 45 || code === 48 || (cloudCover ?? 0) >= 65) {
    return {
      kind: 'cloudy',
      label: (cloudCover ?? 0) >= 80 || code === 3 ? 'Mendung' : 'Berawan',
    };
  }
  return { kind: 'clear', label: code === 0 ? 'Cerah' : 'Cerah Berawan' };
}

export const OPTIONS: APIRoute = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const GET: APIRoute = async ({ request }) => {
  const cacheUrl = new URL('/api/v1/weather.json', request.url);
  const cacheKey = new Request(cacheUrl.toString(), { method: 'GET' });
  const cfCache = typeof caches !== 'undefined' ? ((caches as unknown as { default?: Cache }).default ?? null) : null;

  if (cfCache) {
    const cached = await cfCache.match(cacheKey);
    if (cached) return cached;
  }

  let payload: WeatherPayload = {
    location: 'Karawang, ID',
    lat: -6.3065,
    lon: 107.3025,
    kind: 'clear',
    label: 'Cerah',
    tempC: null,
    humidity: null,
    cloudCover: null,
    windKmh: null,
    precipitationMm: null,
    weatherCode: null,
    isDay: true,
    updatedAt: new Date().toISOString(),
    fallback: true,
  };

  try {
    const res = await fetch(OPEN_METEO_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(3500),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          precipitation?: number;
          rain?: number;
          weather_code?: number;
          wind_speed_10m?: number;
          cloud_cover?: number;
          is_day?: number;
        };
      };
      const cur = json.current;
      if (cur) {
        const weatherCode = typeof cur.weather_code === 'number' ? cur.weather_code : null;
        const cloudCover = typeof cur.cloud_cover === 'number' ? cur.cloud_cover : null;
        const precip = typeof cur.precipitation === 'number' ? cur.precipitation : typeof cur.rain === 'number' ? cur.rain : null;
        const mapped = mapWmoWeather(weatherCode, cloudCover, precip);

        payload = {
          location: 'Karawang, ID',
          lat: -6.3065,
          lon: 107.3025,
          kind: mapped.kind,
          label: mapped.label,
          tempC: typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null,
          humidity: typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : null,
          cloudCover: cloudCover !== null ? Math.round(cloudCover) : null,
          windKmh: typeof cur.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : null,
          precipitationMm: precip,
          weatherCode,
          isDay: cur.is_day !== 0,
          updatedAt: new Date().toISOString(),
          fallback: false,
        };
      }
    }
  } catch {
    // Serve fallback payload without failing map telemetry
  }

  const response = new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': payload.fallback
        ? 'public, max-age=60, s-maxage=60'
        : 'public, max-age=300, s-maxage=900, stale-while-revalidate=1800',
      ...CORS_HEADERS,
    },
  });

  if (cfCache && !payload.fallback) {
    await cfCache.put(cacheKey, response.clone()).catch(() => undefined);
  }

  return response;
};
