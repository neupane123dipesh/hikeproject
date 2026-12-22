import { z } from 'zod';

const trackPointSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().nullable().optional(),
  timestamp: z.string().datetime().nullable().optional(),
});

export const createActivitySchema = z.object({
  trail: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
  title: z.string().trim().min(2).max(140),
  notes: z.string().trim().max(2000).optional(),
  startedAt: z.coerce.date(),
  endedAt: z.coerce.date().nullable().optional(),
  distanceKm: z.coerce.number().min(0).max(10000).optional(),
  elevationGainM: z.coerce.number().min(0).max(10000).optional(),
  durationSeconds: z.coerce.number().min(0).max(10000000).optional(),
  coordinates: z.array(trackPointSchema).max(5000).optional(),
});

export const updateActivitySchema = createActivitySchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update' });
