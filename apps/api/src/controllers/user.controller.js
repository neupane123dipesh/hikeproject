import User from '../models/User.js';
import Trail from '../models/Trail.js';
import Review from '../models/Review.js';
import Activity from '../models/Activity.js';
import { validated } from '../middleware/validate.js';
import { notFound } from '../utils/HttpError.js';

export async function getProfile(req, res) {
  const { id } = validated(req, 'params');
  const user = await User.findById(id);
  if (!user) throw notFound('User not found');

  const [trails, reviewCount, activityStats] = await Promise.all([
    Trail.find({ createdBy: user._id, published: true })
      .sort({ createdAt: -1 })
      .limit(12)
      .select('name slug summary region country difficulty distanceKm elevationGainM coverImageUrl photos ratingAverage ratingCount'),
    Review.countDocuments({ user: user._id }),
    Activity.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          distanceKm: { $sum: '$distanceKm' },
          elevationGainM: { $sum: '$elevationGainM' },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    user: user.toPublicJSON(),
    trails,
    statistics: {
      trailCount: trails.length,
      reviewCount,
      activityCount: activityStats[0]?.count || 0,
      distanceKm: Math.round((activityStats[0]?.distanceKm || 0) * 10) / 10,
      elevationGainM: activityStats[0]?.elevationGainM || 0,
    },
  });
}

export async function getMyTrails(req, res) {
  const items = await Trail.find({ createdBy: req.userId })
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name avatarUrl');
  res.json({ success: true, items });
}
