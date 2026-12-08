import mongoose from 'mongoose';

const needRequestSchema = new mongoose.Schema(
  {
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null },
    requesterName: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    items: [
      {
        category: {
          type: String,
          enum: ['water', 'food', 'medicine', 'shelter', 'power', 'rescue'],
          required: true,
        },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unit: { type: String, default: 'units' },
      },
    ],
    peopleCount: { type: Number, required: true, min: 1 },
    vulnerabilities: {
      childrenCount: { type: Number, default: 0, min: 0 },
      elderlyCount: { type: Number, default: 0, min: 0 },
      medicalUrgent: { type: Boolean, default: false },
      isolated: { type: Boolean, default: false },
    },
    priorityScore: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'triaged', 'assigned', 'fulfilled', 'cancelled'],
      default: 'pending',
    },
    source: {
      type: String,
      enum: ['sos_public', 'coordinator', 'seed'],
      default: 'coordinator',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

needRequestSchema.index({ location: '2dsphere' });
needRequestSchema.index({ status: 1, priorityScore: -1 });
needRequestSchema.index({ zoneId: 1 });

export const NeedRequest = mongoose.model('NeedRequest', needRequestSchema);
