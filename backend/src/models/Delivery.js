import mongoose from 'mongoose';

const deliverySchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    origin: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    destination: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    route: {
      type: { type: String, enum: ['LineString'], default: 'LineString' },
      coordinates: { type: [[Number]], default: [] },
    },
    routeRiskScore: { type: Number, default: 0, min: 0 },
    etaMinutes: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'in_transit', 'rerouted', 'delivered', 'failed'],
      default: 'pending',
    },
    proofOfDelivery: {
      qrCode: { type: String, default: '' },
      photoDataUrl: { type: String, default: '' },
      recipientName: { type: String, default: '' },
      deliveredAt: { type: Date, default: null },
      syncedFromOffline: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

deliverySchema.index({ origin: '2dsphere' });
deliverySchema.index({ destination: '2dsphere' });
deliverySchema.index({ status: 1 });
deliverySchema.index({ driverId: 1 });

export const Delivery = mongoose.model('Delivery', deliverySchema);
