import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['water', 'food', 'medicine', 'shelter', 'power', 'rescue'],
      required: true,
    },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true },
    unitCostInr: { type: Number, required: true, min: 0, default: 0 },
    expiryDate: { type: Date, default: null },
    coldChain: { type: Boolean, default: false },
    minTempC: { type: Number, default: null },
    maxTempC: { type: Number, default: null },
    currentTempC: { type: Number, default: null },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ location: '2dsphere' });
inventoryItemSchema.index({ supplierId: 1, category: 1 });
inventoryItemSchema.index({ expiryDate: 1 });
inventoryItemSchema.index({ coldChain: 1 });

export const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);
