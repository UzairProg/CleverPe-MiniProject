import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const notificationPrefsSchema = new mongoose.Schema(
  {
    email: { type: Boolean, default: true },
    orders: { type: Boolean, default: true },
    merchants: { type: Boolean, default: true },
    customers: { type: Boolean, default: false },
    system: { type: Boolean, default: true },
  },
  { _id: false }
);

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    designation: {
      type: String,
      trim: true,
      default: 'Super Admin',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['super_admin', 'admin'],
      default: 'admin',
    },
    notificationPreferences: {
      type: notificationPrefsSchema,
      default: () => ({}),
    },
    refreshTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.lastLogin = ret.lastLoginAt ?? null;
        delete ret.passwordHash;
        delete ret.refreshTokenHash;
        delete ret.resetPasswordTokenHash;
        delete ret.resetPasswordExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

adminSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

export const Admin = mongoose.model('Admin', adminSchema);
