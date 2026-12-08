import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: ['truck', 'boat', 'drone'], required: true },
    capacityKg: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['available', 'en_route', 'idle', 'stuck', 'off_route', 'maintenance'],
      default: 'available',
      index: true,
    },
    currentLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    heading: { type: Number, default: 0 },
    speedKmh: { type: Number, default: 0 },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedDeliveryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Delivery', default: null },
    lastPingAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

vehicleSchema.index({ currentLocation: '2dsphere' });
vehicleSchema.index({ driverId: 1 });

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
