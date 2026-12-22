export function toGeoPoint(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { type: 'Point', coordinates: [lng, lat] };
}

export function normaliseCoordinates(input = []) {
  if (!Array.isArray(input)) return [];
  return input
    .map((point) => ({
      latitude: Number(point.latitude),
      longitude: Number(point.longitude),
      elevation: Number.isFinite(Number(point.elevation)) ? Number(point.elevation) : null,
    }))
    .filter(
      (point) =>
        Number.isFinite(point.latitude) &&
        Number.isFinite(point.longitude) &&
        point.latitude >= -90 &&
        point.latitude <= 90 &&
        point.longitude >= -180 &&
        point.longitude <= 180,
    );
}
