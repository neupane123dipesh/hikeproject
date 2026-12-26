import mongoose from 'mongoose';

const placeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: { type: String, enum: ['stay', 'food', 'activity'], required: true, index: true },
    region: { type: String, required: true, trim: true, index: true },
    trailSlugs: { type: [String], default: [] },
    summary: { type: String, default: '', trim: true, maxlength: 280 },
    description: { type: String, default: '', trim: true, maxlength: 1200 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    priceRange: { type: String, default: '', trim: true, maxlength: 12 },
    distanceFromTrailheadKm: { type: Number, default: 0, min: 0 },
    tags: { type: [String], default: [] },
    contactPhone: { type: String, default: '', trim: true, maxlength: 40 },
    mapQuery: { type: String, default: '', trim: true, maxlength: 240 },
    imageUrl: { type: String, default: '', trim: true },
    curated: { type: Boolean, default: true },
  },
  { timestamps: true },
);

placeSchema.index({ region: 1, type: 1, rating: -1, reviewCount: -1 });
placeSchema.index({ trailSlugs: 1 });

export default mongoose.model('Place', placeSchema);
