import { z } from 'zod';

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    })
    .refine((data) => data.newPassword !== data.currentPassword, {
      message: 'New password must be different from the current one.',
      path: ['newPassword'],
    }),
};

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(1, 'Full name is required').optional(),
      email: z.string().trim().email('Please provide a valid email address').optional(),
      phone: z.string().trim().max(25, 'Phone number is too long').optional().or(z.literal('')),
      designation: z
        .string()
        .trim()
        .max(60, 'Designation is too long')
        .optional()
        .or(z.literal('')),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one profile field must be provided',
    }),
};

export const updateNotificationPrefsSchema = {
  body: z.object({
    email: z.boolean().optional(),
    orders: z.boolean().optional(),
    merchants: z.boolean().optional(),
    customers: z.boolean().optional(),
    system: z.boolean().optional(),
  }),
};
