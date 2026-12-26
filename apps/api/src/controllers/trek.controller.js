import Activity from '../models/Activity.js';
import TrekSession from '../models/TrekSession.js';
import { validated } from '../middleware/validate.js';
import { badRequest, notFound } from '../utils/HttpError.js';
import { getAccessibleTrail } from '../utils/trailAccess.js';
import { buildTrailChecklist } from '@trail-atlas/shared';

const ACTIVE_STATUSES = ['active', 'paused'];
const MAX_TRACK_POINTS = 2000;

function normaliseChecklist(items = [], previous = []) {
  const previousById = new Map(previous.map((item) => [item.id, item]));
  const now = new Date();
  return items.map((item, index) => {
    const id = item.id || `item-${Date.now()}-${index}`;
    const prior = previousById.get(id);
    const done = Boolean(item.done);
    let doneAt = null;
    if (done) {
      doneAt = item.doneAt || prior?.doneAt || now;
    }
    return {
      id,
      kind: item.kind || 'custom',
      label: item.label,
      done,
      doneAt,
      waypointIndex: item.waypointIndex ?? null,
    };
  });
}

function elapsedSeconds(session, now = new Date()) {
  const started = new Date(session.startedAt).getTime();
  let pausedMs = Number(session.pausedMs) || 0;
  if (session.status === 'paused' && session.pausedAt) {
    pausedMs += now.getTime() - new Date(session.pausedAt).getTime();
  }
  return Math.max(0, Math.round((now.getTime() - started - pausedMs) / 1000));
}

async function findOwnedTrek(req) {
  const { id } = validated(req, 'params');
  const session = await TrekSession.findOne({ _id: id, user: req.userId });
  if (!session) throw notFound('Trek session not found');
  return session;
}

export async function active(req, res) {
  const query = validated(req, 'query');
  const lookup = { user: req.userId, status: { $in: ACTIVE_STATUSES } };
  if (query.trail) {
    const trail = await getAccessibleTrail(query.trail, req);
    lookup.trail = trail._id;
  }
  const item = await TrekSession.findOne(lookup)
    .sort({ updatedAt: -1 })
    .populate('trail', 'name slug region difficulty distanceKm elevationGainM coverImageUrl coordinates waypoints highlights');
  res.json({ success: true, item: item || null });
}

export async function start(req, res) {
  const body = validated(req, 'body');
  const trail = await getAccessibleTrail(body.trailId, req);
  let session = await TrekSession.findOne({
    user: req.userId,
    trail: trail._id,
    status: { $in: ACTIVE_STATUSES },
  }).sort({ updatedAt: -1 });

  if (session) {
    if (!session.checklist?.length) {
      session.checklist = normaliseChecklist(body.checklist || buildTrailChecklist(trail));
      await session.save();
    }
    return res.json({ success: true, item: session, resumed: true });
  }

  const checklist = normaliseChecklist(body.checklist || buildTrailChecklist(trail));
  session = await TrekSession.create({
    user: req.userId,
    trail: trail._id,
    checklist,
    startedAt: new Date(),
    status: 'active',
  });
  res.status(201).json({ success: true, item: session, resumed: false });
}

export async function getOne(req, res) {
  const session = await findOwnedTrek(req);
  res.json({ success: true, item: session });
}

export async function update(req, res) {
  const body = validated(req, 'body');
  const session = await findOwnedTrek(req);
  if (session.status === 'completed' || session.status === 'abandoned') {
    throw badRequest('This trek session has already ended');
  }

  const now = new Date();

  if (body.status === 'paused' && session.status === 'active') {
    session.pausedAt = now;
    session.status = 'paused';
    session.durationSeconds = elapsedSeconds(session, now);
  } else if (body.status === 'active' && session.status === 'paused') {
    if (session.pausedAt) {
      session.pausedMs = (Number(session.pausedMs) || 0) + Math.max(0, now.getTime() - new Date(session.pausedAt).getTime());
    }
    session.pausedAt = null;
    session.status = 'active';
    session.durationSeconds = elapsedSeconds(session, now);
  }

  if (body.checklist) session.checklist = normaliseChecklist(body.checklist, session.checklist);
  if (body.distanceKm !== undefined) session.distanceKm = body.distanceKm;
  if (body.elevationGainM !== undefined) session.elevationGainM = body.elevationGainM;
  if (body.progressPercent !== undefined) session.progressPercent = body.progressPercent;
  if (body.notes !== undefined) session.notes = body.notes;
  if (body.lastPosition !== undefined) {
    session.lastPosition = body.lastPosition
      ? {
          latitude: body.lastPosition.latitude,
          longitude: body.lastPosition.longitude,
          elevation: body.lastPosition.elevation ?? null,
          accuracy: body.lastPosition.accuracy ?? null,
          recordedAt: body.lastPosition.recordedAt || now,
        }
      : null;
  }

  if (body.trackPoints?.length) {
    const existingCount = session.track?.length || 0;
    const available = Math.max(0, MAX_TRACK_POINTS - existingCount);
    const points = body.trackPoints.slice(0, available).map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      elevation: point.elevation ?? null,
      accuracy: point.accuracy ?? null,
      timestamp: point.timestamp || now,
    }));
    if (points.length) session.track.push(...points);
  }

  session.durationSeconds = elapsedSeconds(session, now);
  await session.save();
  res.json({ success: true, item: session });
}

export async function complete(req, res) {
  const body = validated(req, 'body');
  const session = await findOwnedTrek(req);
  const trail = await getAccessibleTrail(String(session.trail), req);

  if (session.status === 'completed') {
    const activity = session.activity ? await Activity.findById(session.activity) : null;
    return res.json({ success: true, item: session, activity });
  }

  const now = new Date();
  if (session.status === 'paused' && session.pausedAt) {
    session.pausedMs = (Number(session.pausedMs) || 0) + Math.max(0, now.getTime() - new Date(session.pausedAt).getTime());
  }
  session.pausedAt = null;
  session.status = 'completed';
  session.endedAt = now;
  if (body.notes !== undefined) session.notes = body.notes;
  if (body.distanceKm !== undefined) session.distanceKm = body.distanceKm;
  if (body.elevationGainM !== undefined) session.elevationGainM = body.elevationGainM;
  if (body.progressPercent !== undefined) session.progressPercent = body.progressPercent;
  session.durationSeconds = elapsedSeconds(session, now);

  const checked = session.checklist.filter((item) => item.done).length;
  const total = session.checklist.length;
  const checklistNote = total ? `Bucket list: ${checked}/${total} complete.` : '';
  const notes = [session.notes, checklistNote].filter(Boolean).join('\n');

  const activity = await Activity.create({
    user: req.userId,
    trail: trail._id,
    title: trail.name || 'Trail trek',
    notes,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    distanceKm: session.distanceKm || 0,
    elevationGainM: session.elevationGainM || 0,
    durationSeconds: session.durationSeconds || 0,
    coordinates: session.track.slice(-MAX_TRACK_POINTS).map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      elevation: point.elevation ?? null,
      timestamp: point.timestamp,
    })),
  });

  session.activity = activity._id;
  await session.save();
  res.json({ success: true, item: session, activity });
}

export async function sos(req, res) {
  const body = validated(req, 'body');
  const session = await findOwnedTrek(req);
  if (session.status === 'completed' || session.status === 'abandoned') {
    throw badRequest('This trek session has already ended');
  }
  const position = session.lastPosition;
  session.sosLog.push({
    message: body.message || 'SOS alert raised from Trek Mode',
    latitude: body.latitude ?? position?.latitude ?? null,
    longitude: body.longitude ?? position?.longitude ?? null,
    accuracy: body.accuracy ?? position?.accuracy ?? null,
    createdAt: new Date(),
  });
  await session.save();
  res.status(201).json({ success: true, item: session });
}
