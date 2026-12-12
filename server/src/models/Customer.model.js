import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.joinedDate = ret.joinedAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

customerSchema.index({ email: 1 });
customerSchema.index({ city: 1 });
customerSchema.index({ joinedAt: -1 });
customerSchema.index({ isBlocked: 1 });
customerSchema.index({
  name: 'text',
  phone: 'text',
  email: 'text',
  city: 'text',
});

export const Customer = mongoose.model('Customer', customerSchema);
