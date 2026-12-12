import { z } from 'zod';
import { NOTIFICATION_TYPES } from '../models/Notification.model.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const notificationIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid notification ID'),
  }),
};

export const listNotificationsSchema = {
  query: z.object({
    type: z.enum(NOTIFICATION_TYPES).optional(),
    unreadOnly: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    q: z.string().trim().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};
