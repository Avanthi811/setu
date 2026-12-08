import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    contactPhone: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    address: { type: String, default: '' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    isOnline: { type: Boolean, default: true, index: true },
    categories: [{ type: String }],
  },
  { timestamps: true }
);

supplierSchema.index({ location: '2dsphere' });
supplierSchema.index({ userId: 1 });

export const Supplier = mongoose.model('Supplier', supplierSchema);
