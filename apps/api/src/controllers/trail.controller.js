import Trail from '../models/Trail.js';
import Favourite from '../models/Favourite.js';
import Review from '../models/Review.js';
import { validated } from '../middleware/validate.js';
import { getAccessibleTrail } from '../utils/trailAccess.js';
import { buildGpx } from '../services/gpx.service.js';
import { badRequest, forbidden } from '../utils/HttpError.js';
import {
  createTrail,
  deleteTrail,
  getTrail,
  getTrailMeta,
  listTrails,
  updateTrail,
} from '../services/trail.service.js';

export async function list(req, res) {
  const query = validated(req, 'query');
  const result = await listTrails(query);
  res.json({ success: true, ...result });
}

export async function featured(req, res) {
  const result = await listTrails({ featured: 'true', sort: 'rating', limit: 6 });
  res.json({ success: true, ...result });
}

export async function meta(req, res) {
  const data = await getTrailMeta();
  res.json({ success: true, ...data });
}

export async function getOne(req, res) {
  const { idOrSlug } = validated(req, 'params');

  let trail;
  try {
    trail = await getTrail(idOrSlug);
  } catch (error) {
    if (!req.userId) throw error;
    const candidate = await getTrail(idOrSlug, { includeUnpublished: true });
    const ownerId = String(candidate.createdBy?._id || candidate.createdBy);
    if (ownerId !== req.userId && req.user.role !== 'admin') throw error;
    trail = candidate;
  }

  let viewer = { isFavourite: false, review: null };
  if (req.userId) {
    const [favourite, review] = await Promise.all([
      Favourite.exists({ user: req.userId, trail: trail._id }),
      Review.findOne({ user: req.userId, trail: trail._id }),
    ]);
    viewer = { isFavourite: Boolean(favourite), review };
  }

  res.json({ success: true, item: trail, viewer });
}

export async function create(req, res) {
  const body = validated(req, 'body');
  const trail = await createTrail(req.userId, body);
  res.status(201).json({ success: true, item: trail });
}

export async function update(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const body = validated(req, 'body');
  const trail = await getTrail(idOrSlug, { includeUnpublished: true });

  if (String(trail.createdBy?._id || trail.createdBy) !== req.userId && req.user.role !== 'admin') {
    throw forbidden('Only the trail author can edit this route');
  }

  const updated = await updateTrail(trail, body);
  res.json({ success: true, item: updated });
}

export async function remove(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const trail = await getTrail(idOrSlug, { includeUnpublished: true });

  if (String(trail.createdBy?._id || trail.createdBy) !== req.userId && req.user.role !== 'admin') {
    throw forbidden('Only the trail author can delete this route');
  }

  await deleteTrail(trail);
  res.json({ success: true });
}

export async function uploadPhoto(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const trail = await getTrail(idOrSlug, { includeUnpublished: true });

  if (String(trail.createdBy?._id || trail.createdBy) !== req.userId && req.user.role !== 'admin') {
    throw forbidden('Only the trail author can add photos');
  }
  if (!req.file) throw badRequest('A valid image file is required');

  const photoUrl = `/uploads/${req.file.filename}`;
  trail.photos.push(photoUrl);
  if (!trail.coverImageUrl) trail.coverImageUrl = photoUrl;
  await trail.save();

  res.status(201).json({ success: true, photoUrl, item: trail });
}

export async function removePhoto(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const { photoUrl } = validated(req, 'body');
  const trail = await getTrail(idOrSlug, { includeUnpublished: true });

  if (String(trail.createdBy?._id || trail.createdBy) !== req.userId && req.user.role !== 'admin') {
    throw forbidden('Only the trail author can remove photos');
  }

  trail.photos = trail.photos.filter((item) => item !== photoUrl);
  if (trail.coverImageUrl === photoUrl) trail.coverImageUrl = trail.photos[0] || '';
  await trail.save();

  res.json({ success: true, item: trail });
}

export async function gpx(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const trail = await getAccessibleTrail(idOrSlug, req);
  const xml = buildGpx(trail);
  const filename = `${trail.slug || 'trail'}.gpx`.replace(/[^a-zA-Z0-9._-]/g, '-');

  res.setHeader('Content-Type', 'application/gpx+xml; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(xml);
}
