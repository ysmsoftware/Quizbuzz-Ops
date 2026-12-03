import { z } from 'zod';

/** One contest, or some rows; never "everything" by leaving both out. */
export const failedJobTargetSchema = z
  .object({ ids: z.array(z.string().min(1)).min(1).max(1000).optional(), contestId: z.string().min(1).optional() })
  .strict()
  .refine((v) => !!v.ids !== !!v.contestId, 'Send either ids or a contestId.');
