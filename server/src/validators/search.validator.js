import { z } from 'zod';

export const globalSearchSchema = {
  query: z.object({
    q: z.string().trim().default(''),
  }),
};
