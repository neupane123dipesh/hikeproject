import Activity from '../models/Activity.js';
import Trail from '../models/Trail.js';
import { validated } from '../middleware/validate.js';
import { badRequest, notFound } from '../utils/HttpError.js';

function buildSummary(items) {
  const distanceKm = items.reduce((sum, item) => sum + (item.distanceKm || 0), 0);
  const elevationGainM = items.reduce((sum, item) => sum + (item.elevationGainM || 0), 0);
  const durationSeconds = items.reduce((sum, item) => sum + (item.durationSeconds || 0), 0);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth = items.filter((item) => new Date(item.startedAt) >= startOfMonth).length;

  return {
    count: items.length,
    distanceKm: Math.round(distanceKm * 10) / 10,
    elevationGainM: Math.round(elevationGainM),
    durationSeconds,
    thisMonth,
  };
}

export async function list(req, res) {
  const items = await Activity.find({ user: req.userId })
    .sort({ startedAt: -1 })
    .populate('trail', 'name slug coverImageUrl');

  res.json({ success: true, items, summary: buildSummary(items) });
}

export async function create(req, res) {
  const body = validated(req, 'body');

  if (body.trail) {
    const trail = await Trail.findById(body.trail).select('_id');
    if (!trail) throw notFound('Linked trail not found');
  }

  if (body.endedAt && body.endedAt < body.startedAt) {
    throw badRequest('Activity cannot end before it starts');
  }

  const payload = { ...body, user: req.userId };
  if (!payload.durationSeconds && payload.endedAt) {
    payload.durationSeconds = Math.max(0, Math.round((payload.endedAt - payload.startedAt) / 1000));
  }

  const item = await Activity.create(payload);
  res.status(201).json({ success: true, item });
}

export async function update(req, res) {
  const { id } = validated(req, 'params');
  const body = validated(req, 'body');

  const item = await Activity.findOneAndUpdate(
    { _id: id, user: req.userId },
    { $set: body },
    { returnDocument: 'after', runValidators: true },
  );

  if (!item) throw notFound('Activity not found');
  res.json({ success: true, item });
}

export async function remove(req, res) {
  const { id } = validated(req, 'params');
  const deleted = await Activity.findOneAndDelete({ _id: id, user: req.userId });
  if (!deleted) throw notFound('Activity not found');
  res.json({ success: true });
}
