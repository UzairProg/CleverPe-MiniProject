import { z } from 'zod';
import { MERCHANT_CATEGORIES, MERCHANT_STATUSES } from '../models/Merchant.model.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const optionalNumber = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? undefined : Number(val)),
  z.number().finite().optional()
);

const normalizedStatus = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() ? val.trim().toLowerCase() : undefined),
  z.enum(MERCHANT_STATUSES).optional()
);

const optionalEmail = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().email('Invalid email address').optional()
);

export const merchantIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid merchant ID'),
  }),
};

export const listMerchantsSchema = {
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    q: z.string().trim().optional(),
    search: z.string().trim().optional(),
    status: normalizedStatus,
    category: z.string().trim().optional(),
    businessType: z.string().trim().optional(),
    city: z.string().trim().optional(),
    minCommission: optionalNumber,
    maxCommission: optionalNumber,
    minGmv: optionalNumber,
    maxGmv: optionalNumber,
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    sort: z.string().trim().optional(),
  }),
};

const settlementBankSchema = z
  .object({
    accountHolderName: z.string().trim().optional(),
    accountLast4: z
      .string()
      .trim()
      .regex(/^\d{4}$/, 'Account last 4 digits must be 4 digits')
      .optional()
      .or(z.literal('')),
  })
  .optional();

export const createMerchantSchema = {
  body: z
    .object({
      name: z.string().trim().min(1).optional(),
      ownerName: z.string().trim().min(1).optional(),
      businessName: z.string().trim().min(1, 'Business name is required'),
      email: optionalEmail,
      phone: z.string().trim().optional(),
      category: z.enum(MERCHANT_CATEGORIES).optional(),
      businessType: z.enum(MERCHANT_CATEGORIES).optional(),
      city: z.string().trim().min(1, 'City is required'),
      state: z.string().trim().optional(),
      gstin: z.string().trim().max(15).optional(),
      GSTIN: z.string().trim().max(15).optional(),
      commissionRate: z.coerce
        .number({ invalid_type_error: 'Commission rate must be a number' })
        .min(0, 'Commission rate must be at least 0')
        .max(100, 'Commission rate cannot exceed 100'),
      status: normalizedStatus,
      onboardedAt: z.string().optional(),
      settlementBank: settlementBankSchema,
    })
    .refine((data) => Boolean(data.name || data.ownerName), {
      message: 'Owner name is required',
      path: ['ownerName'],
    })
    .refine((data) => Boolean(data.category || data.businessType), {
      message: 'Category is required',
      path: ['category'],
    }),
};

export const updateMerchantSchema = {
  params: merchantIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(1).optional(),
      ownerName: z.string().trim().min(1).optional(),
      businessName: z.string().trim().min(1).optional(),
      email: optionalEmail,
      phone: z.string().trim().optional(),
      category: z.enum(MERCHANT_CATEGORIES).optional(),
      businessType: z.enum(MERCHANT_CATEGORIES).optional(),
      city: z.string().trim().min(1).optional(),
      state: z.string().trim().optional(),
      gstin: z.string().trim().max(15).optional(),
      GSTIN: z.string().trim().max(15).optional(),
      commissionRate: z.coerce.number().min(0).max(100).optional(),
      status: normalizedStatus,
      onboardedAt: z.string().optional(),
      settlementBank: settlementBankSchema,
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};

export const updateMerchantStatusSchema = {
  params: merchantIdParamSchema.params,
  body: z.object({
    status: z.preprocess(
      (val) => (typeof val === 'string' ? val.trim().toLowerCase() : val),
      z.enum(MERCHANT_STATUSES, {
        errorMap: () => ({ message: 'Status must be active, inactive, or suspended' }),
      })
    ),
  }),
};
