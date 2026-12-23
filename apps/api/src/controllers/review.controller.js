import Review from '../models/Review.js';
import { validated } from '../middleware/validate.js';
import { forbidden, notFound } from '../utils/HttpError.js';
import { getTrail, recalculateTrailRating } from '../services/trail.service.js';

export async function list(req, res) {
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

  const items = await Review.find({ trail: trail._id })
    .sort({ createdAt: -1 })
    .populate('user', 'name avatarUrl');

  const distribution = await Review.aggregate([
    { $match: { trail: trail._id } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);

  res.json({
    success: true,
    items,
    summary: {
      ratingAverage: trail.ratingAverage,
      ratingCount: trail.ratingCount,
      distribution: Object.fromEntries(distribution.map((row) => [row._id, row.count])),
    },
  });
}

export async function upsert(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const body = validated(req, 'body');
  const trail = await getTrail(idOrSlug);

  const review = await Review.findOneAndUpdate(
    { user: req.userId, trail: trail._id },
    { $set: { ...body, user: req.userId, trail: trail._id } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true, runValidators: true },
  ).populate('user', 'name avatarUrl');

  const summary = await recalculateTrailRating(trail._id);
  res.status(201).json({ success: true, item: review, summary });
}

export async function remove(req, res) {
  const { reviewId } = validated(req, 'params');
  const review = await Review.findById(reviewId);
  if (!review) throw notFound('Review not found');

  const trail = await getTrail(String(review.trail), { includeUnpublished: true });
  const isAuthor = String(review.user) === req.userId;
  const isTrailOwner = String(trail.createdBy?._id || trail.createdBy) === req.userId;

  if (!isAuthor && !isTrailOwner && req.user.role !== 'admin') {
    throw forbidden('You cannot delete this review');
  }

  await review.deleteOne();
  const summary = await recalculateTrailRating(review.trail);
  res.json({ success: true, summary });
}
