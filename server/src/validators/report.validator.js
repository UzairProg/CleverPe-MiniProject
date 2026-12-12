import { z } from 'zod';

export const settlementReportSchema = {
  query: z.object({
    range: z.enum(['today', 'week', 'month']).default('month'),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
  }),
};
