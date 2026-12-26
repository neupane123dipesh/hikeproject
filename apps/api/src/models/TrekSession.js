import mongoose from 'mongoose';

const checklistItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    kind: {
      type: String,
      enum: ['waypoint', 'highlight', 'prep', 'custom', 'stay', 'food', 'activity'],
      default: 'custom',
    },
    label: { type: String, required: true, trim: true, maxlength: 160 },
    done: { type: Boolean, default: false },
    doneAt: { type: Date, default: null },
    waypointIndex: { type: Number, default: null },
  },
  { _id: false },
);

const trackPointSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    elevation: { type: Number, default: null },
    accuracy: { type: Number, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false },
);

const sosEventSchema = new mongoose.Schema(
  {
    message: { type: String, default: '', trim: true, maxlength: 300 },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    accuracy: { type: Number, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const lastPositionSchema = new mongoose.Schema(
  {
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    elevation: { type: Number, default: null },
    accuracy: { type: Number, default: null },
    recordedAt: { type: Date, default: null },
  },
  { _id: false },
);

const trekSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'paused', 'completed', 'abandoned'],
      default: 'active',
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    pausedAt: { type: Date, default: null },
    pausedMs: { type: Number, default: 0, min: 0 },
    durationSeconds: { type: Number, default: 0, min: 0 },
    distanceKm: { type: Number, default: 0, min: 0 },
    elevationGainM: { type: Number, default: 0, min: 0 },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    lastPosition: { type: lastPositionSchema, default: null },
    track: { type: [trackPointSchema], default: [] },
    checklist: { type: [checklistItemSchema], default: [] },
    sosLog: { type: [sosEventSchema], default: [] },
    notes: { type: String, default: '', trim: true, maxlength: 2000 },
    activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', default: null },
  },
  { timestamps: true },
);

trekSessionSchema.index({ user: 1, trail: 1, status: 1 });
trekSessionSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model('TrekSession', trekSessionSchema);
