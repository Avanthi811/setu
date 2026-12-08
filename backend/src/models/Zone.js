import mongoose from 'mongoose';

const zoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    district: { type: String, default: 'Hyderabad' },
    geometry: {
      type: { type: String, enum: ['Polygon'], default: 'Polygon' },
      coordinates: { type: [[[Number]]], required: true },
    },
    centroid: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    population: { type: Number, default: 10000, min: 0 },
    riskLevel: {
      type: String,
      enum: ['low', 'moderate', 'high', 'critical'],
      default: 'low',
      index: true,
    },
    floodDepthCm: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

zoneSchema.index({ geometry: '2dsphere' });
zoneSchema.index({ centroid: '2dsphere' });

export const Zone = mongoose.model('Zone', zoneSchema);
