import mongoose from 'mongoose';

const hazardEventSchema = new mongoose.Schema(
  {
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null },
    type: {
      type: String,
      enum: ['flood', 'bridge_closure', 'landslide', 'power_outage', 'cyclone'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['low', 'moderate', 'high', 'critical'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    geometry: {
      type: { type: String, enum: ['Point', 'Polygon'], default: 'Point' },
      coordinates: { type: mongoose.Schema.Types.Mixed, required: true },
    },
    source: {
      type: String,
      enum: ['open-meteo', 'simulator', 'manual'],
      default: 'manual',
    },
    active: { type: Boolean, default: true },
    metrics: {
      rainfallMm: { type: Number, default: 0 },
      windKmh: { type: Number, default: 0 },
      waterLevelCm: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

hazardEventSchema.index({ geometry: '2dsphere' });
hazardEventSchema.index({ active: 1, severity: 1 });
hazardEventSchema.index({ zoneId: 1 });

export const HazardEvent = mongoose.model('HazardEvent', hazardEventSchema);
