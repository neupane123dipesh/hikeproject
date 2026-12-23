import mongoose from 'mongoose';
import { TRAIL_FEATURE_VALUES, WAYPOINT_TYPE_VALUES } from '@trail-atlas/shared';

const coordinateSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    elevation: { type: Number, default: null },
  },
  { _id: false },
);

const waypointSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: WAYPOINT_TYPE_VALUES, default: 'landmark' },
    description: { type: String, default: '', maxlength: 300, trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    elevation: { type: Number, default: null, min: -500, max: 9000 },
  },
  { _id: false },
);

const elevationPointSchema = new mongoose.Schema(
  {
    distanceKm: { type: Number, required: true, min: 0, max: 10000 },
    elevationM: { type: Number, required: true, min: -500, max: 9000 },
  },
  { _id: false },
);

const trailSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, default: '', maxlength: 280, trim: true },
    description: { type: String, default: '', maxlength: 8000 },
    country: { type: String, default: 'Nepal', trim: true },
    region: { type: String, default: '', trim: true, index: true },
    difficulty: {
      type: String,
      enum: ['easy', 'moderate', 'hard', 'expert'],
      default: 'moderate',
      index: true,
    },
    distanceKm: { type: Number, required: true, min: 0 },
    elevationGainM: { type: Number, default: 0, min: 0 },
    maxAltitudeM: { type: Number, default: 0, min: 0 },
    estimatedDurationMinutes: { type: Number, default: 60, min: 1 },
    routeType: {
      type: String,
      enum: ['loop', 'out-and-back', 'point-to-point'],
      default: 'loop',
    },
    bestSeason: { type: String, default: '', trim: true },
    permits: { type: String, default: '', maxlength: 500, trim: true },
    gettingThere: { type: String, default: '', maxlength: 2000, trim: true },
    safetyNotes: { type: String, default: '', maxlength: 2000, trim: true },
    highlights: { type: [String], default: [] },
    tags: { type: [String], default: [], index: true },
    features: {
      type: [{ type: String, enum: TRAIL_FEATURE_VALUES }],
      default: [],
      index: true,
    },
    waypoints: { type: [waypointSchema], default: [] },
    elevationProfile: { type: [elevationPointSchema], default: [] },
    coordinates: { type: [coordinateSchema], default: [] },
    startLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    coverImageUrl: { type: String, default: '', trim: true },
    photos: { type: [String], default: [] },
    published: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false, index: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    favouriteCount: { type: Number, default: 0, min: 0 },
    viewCount: { type: Number, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

trailSchema.index({ name: 'text', summary: 'text', description: 'text', region: 'text', country: 'text' });
trailSchema.index({ startLocation: '2dsphere' }, { sparse: true });
trailSchema.index({ ratingAverage: -1, ratingCount: -1 });
trailSchema.index({ distanceKm: 1 });
trailSchema.index({ createdAt: -1 });

trailSchema.virtual('coverImage').get(function coverImage() {
  return this.coverImageUrl || this.photos?.[0] || '';
});

export default mongoose.model('Trail', trailSchema);
