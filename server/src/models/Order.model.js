import mongoose from 'mongoose';

export const PAYMENT_METHODS = ['UPI', 'Card', 'EMI', 'Netbanking', 'Wallet', 'COD'];
export const ORDER_STATUSES = ['Placed', 'Confirmed', 'Delivered', 'Cancelled', 'Refunded'];
export const SETTLEMENT_STATUSES = ['unsettled', 'settled'];

const orderItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    merchant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Merchant',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: PAYMENT_METHODS,
    },
    status: {
      type: String,
      required: true,
      enum: ORDER_STATUSES,
      default: 'Placed',
    },
    settlementStatus: {
      type: String,
      required: true,
      enum: SETTLEMENT_STATUSES,
      default: 'unsettled',
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ merchant: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ merchant: 1, settlementStatus: 1, status: 1 });
orderSchema.index({ paymentMethod: 1 });
orderSchema.index({ orderId: 'text' });

export const Order = mongoose.model('Order', orderSchema);
