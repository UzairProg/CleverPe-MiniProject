import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const optionalNumber = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? undefined : Number(val)),
  z.number().finite().optional()
);

const optionalBoolean = z.preprocess((val) => {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  return undefined;
}, z.boolean().optional());

export const customerIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid customer ID'),
  }),
};

export const listCustomersSchema = {
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    q: z.string().trim().optional(),
    search: z.string().trim().optional(),
    city: z.string().trim().optional(),
    isBlocked: optionalBoolean,
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    joinedRange: z.enum(['all', '30', '90', '365']).optional(),
    minOrders: optionalNumber,
    maxOrders: optionalNumber,
    minSpent: optionalNumber,
    maxSpent: optionalNumber,
    sort: z.string().trim().optional(),
    sortBy: z.string().trim().optional(),
  }),
};

export const customerOrdersSchema = {
  params: customerIdParamSchema.params,
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
};

export const updateCustomerSchema = {
  params: customerIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(1, 'Name cannot be empty').optional(),
      email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
      phone: z.string().trim().min(6, 'Phone number is too short').optional(),
      city: z.string().trim().min(1, 'City cannot be empty').optional(),
      state: z.string().trim().optional(),
      isBlocked: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};
