import mongoose from 'mongoose';
import Trail from '../models/Trail.js';
import Review from '../models/Review.js';
import Favourite from '../models/Favourite.js';
import Activity from '../models/Activity.js';
import TrailReport from '../models/TrailReport.js';
import { notFound } from '../utils/HttpError.js';
import { uniqueSlug } from '../utils/slug.js';
import { normaliseCoordinates, toGeoPoint } from '../utils/geo.js';

const SORTS = {
  newest: { createdAt: -1 },
  rating: { ratingAverage: -1, ratingCount: -1 },
  popular: { favouriteCount: -1, viewCount: -1 },
  'distance-asc': { distanceKm: 1 },
  'distance-desc': { distanceKm: -1 },
  'elevation-asc': { elevationGainM: 1 },
  'elevation-desc': { elevationGainM: -1 },
};

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanList(values = [], lowercase = false) {
  const seen = new Set();
  const output = [];
  for (const value of values) {
    const clean = String(value).trim();
    if (!clean) continue;
    const key = lowercase ? clean.toLowerCase() : clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(lowercase ? clean.toLowerCase() : clean);
  }
  return output;
}

export function buildTrailFilter(query = {}) {
  const filter = { published: true };

  if (query.difficulty) filter.difficulty = query.difficulty;
  if (query.routeType) filter.routeType = query.routeType;
  if (query.country) filter.country = new RegExp(`^${escapeRegex(query.country)}$`, 'i');
  if (query.region) filter.region = new RegExp(escapeRegex(query.region), 'i');
  if (query.tag) filter.tags = new RegExp(`^${escapeRegex(query.tag)}$`, 'i');
  if (query.featured === 'true') filter.featured = true;

  const featureList = Array.isArray(query.features)
    ? query.features
    : query.features
      ? String(query.features).split(',').map((item) => item.trim()).filter(Boolean)
      : [];
  if (featureList.length) {
    filter.features = { $all: featureList };
  }

  if (query.minDistance !== undefined || query.maxDistance !== undefined) {
    filter.distanceKm = {};
    if (query.minDistance !== undefined) filter.distanceKm.$gte = query.minDistance;
    if (query.maxDistance !== undefined) filter.distanceKm.$lte = query.maxDistance;
  }

  if (query.minElevation !== undefined || query.maxElevation !== undefined) {
    filter.elevationGainM = {};
    if (query.minElevation !== undefined) filter.elevationGainM.$gte = query.minElevation;
    if (query.maxElevation !== undefined) filter.elevationGainM.$lte = query.maxElevation;
  }

  if (query.maxDuration !== undefined) {
    filter.estimatedDurationMinutes = { $lte: query.maxDuration };
  }

  if (Number.isFinite(query.lat) && Number.isFinite(query.lng)) {
    const radiusKm = Number.isFinite(query.radiusKm) ? query.radiusKm : 50;
    filter.startLocation = {
      $geoWithin: {
        $centerSphere: [[query.lng, query.lat], radiusKm / 6378.1],
      },
    };
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: pattern },
      { summary: pattern },
      { description: pattern },
      { region: pattern },
      { country: pattern },
      { tags: pattern },
    ];
  }

  return filter;
}

export async function listTrails(query = {}) {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 12, 1), 50);
  const filter = buildTrailFilter(query);
  const sort = SORTS[query.sort] || SORTS.newest;

  const [items, total] = await Promise.all([
    Trail.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('createdBy', 'name avatarUrl'),
    Trail.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      hasNext: page * limit < total,
    },
  };
}

export async function getTrail(idOrSlug, { includeUnpublished = false } = {}) {
  const conditions = [{ slug: idOrSlug }];
  if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
    conditions.push({ _id: idOrSlug });
  }

  const filter = { $or: conditions };
  if (!includeUnpublished) filter.published = true;

  const trail = await Trail.findOneAndUpdate(
    filter,
    includeUnpublished ? {} : { $inc: { viewCount: 1 } },
    { returnDocument: 'after' },
  ).populate('createdBy', 'name avatarUrl');

  if (!trail) throw notFound('Trail not found');
  return trail;
}

export async function getTrailMeta() {
  const published = { published: true };
  const [regions, countries, difficulties, totals, topTags, trailCount] = await Promise.all([
    Trail.distinct('region', { ...published, region: { $ne: '' } }),
    Trail.distinct('country', { ...published, country: { $ne: '' } }),
    Trail.distinct('difficulty', published),
    Trail.aggregate([
      { $match: published },
      {
        $group: {
          _id: null,
          totalDistanceKm: { $sum: '$distanceKm' },
          averageDistanceKm: { $avg: '$distanceKm' },
          maximumAltitudeM: { $max: '$maxAltitudeM' },
        },
      },
    ]),
    Trail.aggregate([
      { $match: published },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 12 },
    ]),
    Trail.countDocuments(published),
  ]);

  return {
    regions: regions.sort((a, b) => a.localeCompare(b)),
    countries: countries.sort((a, b) => a.localeCompare(b)),
    difficulties,
    tags: topTags.map((item) => item._id),
    statistics: {
      trailCount,
      totalDistanceKm: Math.round(totals[0]?.totalDistanceKm || 0),
      averageDistanceKm: Math.round((totals[0]?.averageDistanceKm || 0) * 10) / 10,
      maximumAltitudeM: totals[0]?.maximumAltitudeM || 0,
    },
  };
}

export function normaliseWaypoints(waypoints = []) {
  return waypoints
    .map((waypoint) => ({
      name: String(waypoint.name || '').trim(),
      type: waypoint.type || 'landmark',
      description: String(waypoint.description || '').trim(),
      latitude: Number(waypoint.latitude),
      longitude: Number(waypoint.longitude),
      elevation: waypoint.elevation === null || waypoint.elevation === undefined || waypoint.elevation === '' ? null : Number(waypoint.elevation),
    }))
    .filter(
      (waypoint) =>
        waypoint.name &&
        Number.isFinite(waypoint.latitude) &&
        Number.isFinite(waypoint.longitude),
    );
}

export function normaliseElevationProfile(profile = []) {
  return profile
    .map((point) => ({
      distanceKm: Number(point.distanceKm),
      elevationM: Number(point.elevationM),
    }))
    .filter((point) => Number.isFinite(point.distanceKm) && Number.isFinite(point.elevationM))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function createTrail(userId, data) {
  const coordinates = normaliseCoordinates(data.coordinates || []);
  const photos = data.photos || [];
  const trail = await Trail.create({
    ...data,
    slug: uniqueSlug(data.name),
    country: data.country || 'Nepal',
    coordinates,
    photos,
    coverImageUrl: data.coverImageUrl || photos[0] || '',
    tags: cleanList(data.tags || [], true),
    highlights: cleanList(data.highlights || []),
    features: cleanList(data.features || [], true),
    waypoints: normaliseWaypoints(data.waypoints || []),
    elevationProfile: normaliseElevationProfile(data.elevationProfile || []),
    startLocation: coordinates.length
      ? toGeoPoint(coordinates[0].latitude, coordinates[0].longitude)
      : undefined,
    createdBy: userId,
  });
  return trail.populate('createdBy', 'name avatarUrl');
}

export async function updateTrail(trail, data) {
  const updates = { ...data };
  let clearStartLocation = false;

  if (data.coordinates) {
    updates.coordinates = normaliseCoordinates(data.coordinates);
    if (updates.coordinates.length) {
      updates.startLocation = toGeoPoint(updates.coordinates[0].latitude, updates.coordinates[0].longitude);
    } else {
      delete updates.startLocation;
      clearStartLocation = true;
    }
  }

  if (data.tags) updates.tags = cleanList(data.tags, true);
  if (data.highlights) updates.highlights = cleanList(data.highlights);
  if (data.features) updates.features = cleanList(data.features, true);
  if (data.waypoints) updates.waypoints = normaliseWaypoints(data.waypoints);
  if (data.elevationProfile) updates.elevationProfile = normaliseElevationProfile(data.elevationProfile);

  Object.assign(trail, updates);
  if (clearStartLocation) trail.set('startLocation', undefined);

  if (data.photos && !data.coverImageUrl && !trail.coverImageUrl) {
    trail.coverImageUrl = data.photos[0] || '';
  }

  await trail.save();
  return trail.populate('createdBy', 'name avatarUrl');
}

export async function deleteTrail(trail) {
  await Promise.all([
    Review.deleteMany({ trail: trail._id }),
    Favourite.deleteMany({ trail: trail._id }),
    TrailReport.deleteMany({ trail: trail._id }),
    Activity.updateMany({ trail: trail._id }, { $set: { trail: null } }),
    Trail.deleteOne({ _id: trail._id }),
  ]);
}

export async function recalculateTrailRating(trailId) {
  const stats = await Review.aggregate([
    { $match: { trail: new mongoose.Types.ObjectId(String(trailId)) } },
    {
      $group: {
        _id: '$trail',
        average: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const average = Math.round((stats[0]?.average || 0) * 100) / 100;
  const count = stats[0]?.count || 0;
  await Trail.updateOne({ _id: trailId }, { $set: { ratingAverage: average, ratingCount: count } });
  return { ratingAverage: average, ratingCount: count };
}

export async function recalculateFavouriteCount(trailId) {
  const count = await Favourite.countDocuments({ trail: trailId });
  await Trail.updateOne({ _id: trailId }, { $set: { favouriteCount: count } });
  return count;
}
