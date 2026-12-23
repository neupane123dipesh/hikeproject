import { z } from 'zod';
import { TRAIL_CONDITION_VALUES } from '@trail-atlas/shared';

export const reportSchema = z.object({
  condition: z.enum(TRAIL_CONDITION_VALUES),
  note: z.string().trim().max(600).optional(),
});

export const reportParamsSchema = z.object({
  idOrSlug: z.string().trim().min(1).max(200),
  reportId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid report identifier'),
});
