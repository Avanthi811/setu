import mongoose from 'mongoose';

const securityAuditLogSchema = new mongoose.Schema(
  {
    event: { type: String, required: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    email: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    success: { type: Boolean, required: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

securityAuditLogSchema.index({ timestamp: -1 });
securityAuditLogSchema.index({ userId: 1, timestamp: -1 });
securityAuditLogSchema.index({ event: 1, timestamp: -1 });

export const SecurityAuditLog = mongoose.model('SecurityAuditLog', securityAuditLogSchema);
