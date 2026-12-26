import { z } from 'zod';

const checklistItemSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  kind: z
    .enum(['waypoint', 'highlight', 'prep', 'custom', 'stay', 'food', 'activity'])
    .optional(),
  label: z.string().trim().min(1, 'Checklist label is required').max(160),
  done: z.boolean().optional(),
  doneAt: z.coerce.date().nullable().optional(),
  waypointIndex: z.coerce.number().int().min(0).max(500).nullable().optional(),
});

const positionSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().min(-500).max(9000).nullable().optional(),
  accuracy: z.coerce.number().min(0).max(100000).nullable().optional(),
  recordedAt: z.coerce.date().optional(),
});

const trackPointSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().min(-500).max(9000).nullable().optional(),
  accuracy: z.coerce.number().min(0).max(100000).nullable().optional(),
  timestamp: z.coerce.date().optional(),
});

export const startTrekSchema = z.object({
  trailId: z.string().trim().min(1).max(200),
  checklist: z.array(checklistItemSchema).max(60).optional(),
});

export const activeTrekQuerySchema = z.object({
  trail: z.string().trim().min(1).max(200).optional(),
});

export const updateTrekSchema = z
  .object({
    status: z.enum(['active', 'paused']).optional(),
    checklist: z.array(checklistItemSchema).max(60).optional(),
    distanceKm: z.coerce.number().min(0).max(10000).optional(),
    elevationGainM: z.coerce.number().min(0).max(10000).optional(),
    progressPercent: z.coerce.number().min(0).max(100).optional(),
    lastPosition: positionSchema.nullable().optional(),
    trackPoints: z.array(trackPointSchema).max(100).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

export const completeTrekSchema = z.object({
  notes: z.string().trim().max(2000).optional(),
  distanceKm: z.coerce.number().min(0).max(10000).optional(),
  elevationGainM: z.coerce.number().min(0).max(10000).optional(),
  progressPercent: z.coerce.number().min(0).max(100).optional(),
});

export const sosSchema = z.object({
  message: z.string().trim().max(300).optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  accuracy: z.coerce.number().min(0).max(100000).nullable().optional(),
});
