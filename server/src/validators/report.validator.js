import { z } from 'zod';

export const settlementReportSchema = {
  query: z.object({
    range: z.enum(['today', 'week', 'month', 'custom']).default('month'),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    q: z.string().trim().optional(),
  }),
};
