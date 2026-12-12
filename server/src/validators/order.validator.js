import { z } from 'zod';
import { ORDER_STATUSES, PAYMENT_METHODS, SETTLEMENT_STATUSES } from '../models/Order.model.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const STATUS_ALIASES = {
  placed: 'Placed',
  pending: 'Placed',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  completed: 'Delivered',
  cancelled: 'Cancelled',
  canceled: 'Cancelled',
  failed: 'Cancelled',
  refunded: 'Refunded',
};

const PAYMENT_ALIASES = {
  upi: 'UPI',
  card: 'Card',
  emi: 'EMI',
  netbanking: 'Netbanking',
  wallet: 'Wallet',
  cod: 'COD',
};

export function normalizeOrderStatus(val) {
  if (typeof val !== 'string' || !val.trim()) return undefined;
  return STATUS_ALIASES[val.trim().toLowerCase()] ?? val.trim();
}

export function normalizePaymentMethod(val) {
  if (typeof val !== 'string' || !val.trim()) return undefined;
  return PAYMENT_ALIASES[val.trim().toLowerCase()] ?? val.trim();
}

const optionalNumber = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? undefined : Number(val)),
  z.number().finite().nonnegative().optional()
);

export const orderIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid order ID'),
  }),
};

export const listOrdersSchema = {
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    q: z.string().trim().optional(),
    search: z.string().trim().optional(),
    status: z.preprocess(normalizeOrderStatus, z.enum(ORDER_STATUSES).optional()),
    merchant: z.string().trim().optional(),
    paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS).optional()),
    settlementStatus: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() ? val.trim().toLowerCase() : undefined),
      z.enum(SETTLEMENT_STATUSES).optional()
    ),
    range: z.enum(['today', 'week', 'month', 'custom']).optional(),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    minAmount: optionalNumber,
    maxAmount: optionalNumber,
    sort: z.string().trim().optional(),
  }),
};

const orderItemInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Item name is required'),
    quantity: z.coerce.number().int().min(1).optional(),
    qty: z.coerce.number().int().min(1).optional(),
    unitPrice: z.coerce.number().nonnegative().optional(),
    price: z.coerce.number().nonnegative().optional(),
  })
  .refine((item) => item.quantity !== undefined || item.qty !== undefined, {
    message: 'Item quantity is required',
  })
  .refine((item) => item.unitPrice !== undefined || item.price !== undefined, {
    message: 'Item unit price is required',
  });

export const updateOrderSchema = {
  params: orderIdParamSchema.params,
  body: z
    .object({
      status: z.preprocess(normalizeOrderStatus, z.enum(ORDER_STATUSES).optional()),
      paymentMethod: z.preprocess(normalizePaymentMethod, z.enum(PAYMENT_METHODS).optional()),
      settlementStatus: z.preprocess(
        (val) => (typeof val === 'string' && val.trim() ? val.trim().toLowerCase() : undefined),
        z.enum(SETTLEMENT_STATUSES).optional()
      ),
      items: z
        .array(orderItemInputSchema)
        .min(1, 'Order must contain at least one item')
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};
