import Favourite from '../models/Favourite.js';
import Trail from '../models/Trail.js';
import { validated } from '../middleware/validate.js';
import { notFound } from '../utils/HttpError.js';
import { recalculateFavouriteCount } from '../services/trail.service.js';

export async function list(req, res) {
  const items = await Favourite.find({ user: req.userId })
    .sort({ createdAt: -1 })
    .populate({
      path: 'trail',
      populate: { path: 'createdBy', select: 'name avatarUrl' },
    });

  res.json({ success: true, items: items.filter((item) => item.trail) });
}

export async function add(req, res) {
  const { trailId } = validated(req, 'params');
  const trail = await Trail.findOne({ _id: trailId, published: true });
  if (!trail) throw notFound('Trail not found');

  await Favourite.updateOne(
    { user: req.userId, trail: trail._id },
    { $setOnInsert: { user: req.userId, trail: trail._id } },
    { upsert: true },
  );

  const count = await recalculateFavouriteCount(trail._id);
  res.status(201).json({ success: true, favouriteCount: count });
}

export async function remove(req, res) {
  const { trailId } = validated(req, 'params');
  await Favourite.findOneAndDelete({ user: req.userId, trail: trailId });
  const count = await recalculateFavouriteCount(trailId);
  res.json({ success: true, favouriteCount: count });
}
