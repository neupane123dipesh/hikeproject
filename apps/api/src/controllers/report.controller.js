import TrailReport from '../models/TrailReport.js';
import Trail from '../models/Trail.js';
import { validated } from '../middleware/validate.js';
import { forbidden, notFound } from '../utils/HttpError.js';
import { getTrail } from '../services/trail.service.js';
import { getAccessibleTrail } from '../utils/trailAccess.js';

export async function list(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const trail = await getAccessibleTrail(idOrSlug, req);

  const [items, counts] = await Promise.all([
    TrailReport.find({ trail: trail._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('user', 'name avatarUrl'),
    TrailReport.aggregate([
      { $match: { trail: trail._id } },
      { $group: { _id: '$condition', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = Object.fromEntries(counts.map((row) => [row._id, row.count]));
  res.json({
    success: true,
    items,
    summary: {
      total: counts.reduce((sum, row) => sum + row.count, 0),
      counts: countMap,
      latest: items[0] || null,
    },
  });
}

export async function create(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const body = validated(req, 'body');
  const trail = await getTrail(idOrSlug);

  const item = await TrailReport.create({
    user: req.userId,
    trail: trail._id,
    condition: body.condition,
    note: body.note || '',
  });
  await item.populate('user', 'name avatarUrl');
  res.status(201).json({ success: true, item });
}

export async function remove(req, res) {
  const { reportId } = validated(req, 'params');
  const report = await TrailReport.findById(reportId);
  if (!report) throw notFound('Report not found');

  const trail = await Trail.findById(report.trail).select('createdBy');
  const isAuthor = String(report.user) === req.userId;
  const isTrailOwner = trail && String(trail.createdBy) === req.userId;
  if (!isAuthor && !isTrailOwner && req.user.role !== 'admin') {
    throw forbidden('You cannot delete this report');
  }

  await report.deleteOne();
  res.json({ success: true });
}
