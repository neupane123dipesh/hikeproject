import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '', maxlength: 120, trim: true },
    comment: { type: String, default: '', maxlength: 2000, trim: true },
  },
  { timestamps: true },
);

reviewSchema.index({ user: 1, trail: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
