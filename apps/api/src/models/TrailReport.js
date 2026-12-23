import mongoose from 'mongoose';
import { TRAIL_CONDITION_VALUES } from '@trail-atlas/shared';

const trailReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', required: true, index: true },
    condition: {
      type: String,
      enum: TRAIL_CONDITION_VALUES,
      required: true,
    },
    note: { type: String, default: '', maxlength: 600, trim: true },
  },
  { timestamps: true },
);

trailReportSchema.index({ trail: 1, createdAt: -1 });

export default mongoose.model('TrailReport', trailReportSchema);
