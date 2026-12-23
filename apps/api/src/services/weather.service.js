const CACHE_TTL_MS = 30 * 60 * 1000;
const cache = new Map();

const WEATHER_CODES = {
  0: ['Clear sky', 'clear'],
  1: ['Mainly clear', 'clear'],
  2: ['Partly cloudy', 'cloudy'],
  3: ['Overcast', 'cloudy'],
  45: ['Fog', 'fog'],
  48: ['Rime fog', 'fog'],
  51: ['Light drizzle', 'rain'],
  53: ['Drizzle', 'rain'],
  55: ['Dense drizzle', 'rain'],
  56: ['Freezing drizzle', 'rain'],
  57: ['Freezing drizzle', 'rain'],
  61: ['Light rain', 'rain'],
  63: ['Moderate rain', 'rain'],
  65: ['Heavy rain', 'rain'],
  66: ['Freezing rain', 'rain'],
  67: ['Freezing rain', 'rain'],
  71: ['Light snow', 'snow'],
  73: ['Snow', 'snow'],
  75: ['Heavy snow', 'snow'],
  77: ['Snow grains', 'snow'],
  80: ['Light showers', 'rain'],
  81: ['Rain showers', 'rain'],
  82: ['Violent showers', 'rain'],
  85: ['Snow showers', 'snow'],
  86: ['Heavy snow showers', 'snow'],
  95: ['Thunderstorm', 'storm'],
  96: ['Thunderstorm with hail', 'storm'],
  99: ['Thunderstorm with hail', 'storm'],
};

export function describeWeatherCode(code) {
  const [description, kind] = WEATHER_CODES[Number(code)] || ['Unknown conditions', 'cloudy'];
  return { description, kind };
}

export function buildForecastUrl(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: Number(latitude).toFixed(4),
    longitude: Number(longitude).toFixed(4),
    current: 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '5',
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export function parseForecast(payload) {
  if (!payload || !payload.current || !payload.daily) return null;

  const currentDescription = describeWeatherCode(payload.current.weather_code);
  const times = payload.daily.time || [];
  const daily = times.map((date, index) => {
    const description = describeWeatherCode(payload.daily.weather_code?.[index]);
    return {
      date,
      weatherCode: payload.daily.weather_code?.[index] ?? null,
      description: description.description,
      kind: description.kind,
      minC: payload.daily.temperature_2m_min?.[index] ?? null,
      maxC: payload.daily.temperature_2m_max?.[index] ?? null,
      precipitationChance: payload.daily.precipitation_probability_max?.[index] ?? null,
      windKph: payload.daily.wind_speed_10m_max?.[index] ?? null,
      sunrise: payload.daily.sunrise?.[index] || null,
      sunset: payload.daily.sunset?.[index] || null,
    };
  });

  return {
    current: {
      temperatureC: payload.current.temperature_2m ?? null,
      apparentC: payload.current.apparent_temperature ?? null,
      precipitationMm: payload.current.precipitation ?? null,
      windKph: payload.current.wind_speed_10m ?? null,
      weatherCode: payload.current.weather_code ?? null,
      description: currentDescription.description,
      kind: currentDescription.kind,
    },
    daily,
    timezone: payload.timezone || 'auto',
    elevationM: payload.elevation ?? null,
  };
}

export async function getForecast(latitude, longitude, { fetchImpl = globalThis.fetch, now = Date.now() } = {}) {
  const key = `${Number(latitude).toFixed(2)},${Number(longitude).toFixed(2)}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    return { ...cached.value, cached: true };
  }

  if (typeof fetchImpl !== 'function') {
    throw new Error('Weather service is unavailable');
  }

  let response;
  try {
    response = await fetchImpl(buildForecastUrl(latitude, longitude), {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error('Weather service is unavailable');
  }

  if (!response.ok) throw new Error('Weather service is unavailable');
  const payload = await response.json().catch(() => null);
  const forecast = parseForecast(payload);
  if (!forecast) throw new Error('Weather service returned an unexpected response');

  const value = { ...forecast, fetchedAt: new Date(now).toISOString() };
  cache.set(key, { value, expiresAt: now + CACHE_TTL_MS });
  return { ...value, cached: false };
}

export function clearWeatherCache() {
  cache.clear();
}
