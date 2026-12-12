import mongoose from 'mongoose';

export const MERCHANT_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Grocery',
  'Pharmacy',
  'Restaurant',
  'Furniture',
  'Education',
  'Travel',
  'Home & Living',
  'Books',
  'Food & Beverage',
  'Sports & Fitness',
  'Other',
];

export const MERCHANT_STATUSES = ['active', 'inactive', 'suspended'];

const settlementBankSchema = new mongoose.Schema(
  {
    accountHolderName: { type: String, trim: true, default: '' },
    accountLast4: { type: String, trim: true, maxlength: 4, default: '' },
  },
  { _id: false }
);

const merchantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      required: true,
      enum: MERCHANT_CATEGORIES,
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
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: MERCHANT_STATUSES,
      default: 'active',
    },
    onboardedAt: {
      type: Date,
      default: Date.now,
    },
    settlementBank: {
      type: settlementBankSchema,
      default: () => ({ accountHolderName: '', accountLast4: '' }),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.ownerName = ret.name;
        ret.businessType = ret.category;
        ret.GSTIN = ret.gstin || '';
        delete ret.__v;
        return ret;
      },
    },
  }
);

merchantSchema.index({ status: 1 });
merchantSchema.index({ category: 1 });
merchantSchema.index({ city: 1 });
merchantSchema.index({ onboardedAt: -1 });
merchantSchema.index({ commissionRate: 1 });
merchantSchema.index({
  name: 'text',
  businessName: 'text',
  email: 'text',
  phone: 'text',
  gstin: 'text',
  city: 'text',
});

export const Merchant = mongoose.model('Merchant', merchantSchema);
