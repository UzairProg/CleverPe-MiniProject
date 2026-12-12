import { z } from 'zod';

export const dashboardRangeSchema = {
  query: z.object({
    range: z.enum(['today', 'week', 'month', 'custom']).default('month'),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  }),
};
