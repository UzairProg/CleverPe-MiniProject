import { z } from 'zod';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../models/AuditLog.model.js';

export const listAuditLogsSchema = {
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    entity: z.enum(AUDIT_ENTITIES).optional(),
    action: z.enum(AUDIT_ACTIONS).optional(),
    admin: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid admin ID')
      .optional(),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
  }),
};
