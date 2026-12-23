import { HttpError } from '../utils/HttpError.js';
import { validated } from '../middleware/validate.js';
import { getAccessibleTrail } from '../utils/trailAccess.js';
import { getForecast } from '../services/weather.service.js';
import { badRequest } from '../utils/HttpError.js';

function trailCoordinates(trail) {
  const start = trail.startLocation?.coordinates;
  if (Array.isArray(start) && start.length === 2) {
    const [longitude, latitude] = start;
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return { latitude, longitude };
    }
  }
  const first = trail.coordinates?.[0];
  if (first && Number.isFinite(Number(first.latitude)) && Number.isFinite(Number(first.longitude))) {
    return { latitude: Number(first.latitude), longitude: Number(first.longitude) };
  }
  return null;
}

export async function weather(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const trail = await getAccessibleTrail(idOrSlug, req);
  const coordinates = trailCoordinates(trail);
  if (!coordinates) {
    throw badRequest('Add coordinates to this trail to see a weather forecast');
  }

  try {
    const forecast = await getForecast(coordinates.latitude, coordinates.longitude);
    res.json({ success: true, forecast });
  } catch (error) {
    throw new HttpError(502, error.message || 'Weather is temporarily unavailable');
  }
}
