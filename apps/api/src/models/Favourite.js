import mongoose from 'mongoose';

const favouriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', required: true, index: true },
  },
  { timestamps: true },
);

favouriteSchema.index({ user: 1, trail: 1 }, { unique: true });

export default mongoose.model('Favourite', favouriteSchema);
