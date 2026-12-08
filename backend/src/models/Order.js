import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    needRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'NeedRequest', default: null },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null },
    items: [
      {
        inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
        name: { type: String, required: true },
        category: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unit: { type: String, default: 'units' },
        unitCostInr: { type: Number, required: true, min: 0 },
      },
    ],
    totalCostInr: { type: Number, required: true, min: 0 },
    requiresApproval: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['pending_approval', 'approved', 'rejected', 'dispatched', 'delivered', 'cancelled'],
      default: 'approved',
    },
    createdByAgent: { type: Boolean, default: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
  },
  { timestamps: true }
);

orderSchema.index({ status: 1, requiresApproval: 1 });
orderSchema.index({ supplierId: 1 });
orderSchema.index({ zoneId: 1 });

export const Order = mongoose.model('Order', orderSchema);
