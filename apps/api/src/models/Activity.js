import mongoose from 'mongoose';

const trackPointSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    elevation: { type: Number, default: null },
    timestamp: { type: Date, default: null },
  },
  { _id: false },
);

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', default: null },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    notes: { type: String, default: '', maxlength: 2000 },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    distanceKm: { type: Number, default: 0, min: 0 },
    elevationGainM: { type: Number, default: 0, min: 0 },
    durationSeconds: { type: Number, default: 0, min: 0 },
    coordinates: { type: [trackPointSchema], default: [] },
  },
  { timestamps: true },
);

activitySchema.index({ user: 1, startedAt: -1 });

export default mongoose.model('Activity', activitySchema);
