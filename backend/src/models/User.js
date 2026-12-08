import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['admin', 'coordinator', 'supplier', 'driver', 'citizen'],
      default: 'citizen',
      index: true,
    },
    phone: { type: String, trim: true, default: '' },
    preferredLocale: { type: String, enum: ['en', 'te', 'hi'], default: 'en' },
    totpSecret: { type: String, select: false, default: '' },
    totpEnabled: { type: Boolean, default: false },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockUntil: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
