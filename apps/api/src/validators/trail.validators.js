import { z } from 'zod';
import {
  TRAIL_FEATURE_VALUES,
  WAYPOINT_TYPE_VALUES,
} from '@trail-atlas/shared';

const optionalNumber = (min, max) =>
  z
    .union([z.literal(''), z.coerce.number().min(min).max(max)])
    .optional()
    .transform((value) => (value === '' || value === undefined ? undefined : value));

const featureListSchema = z.preprocess(
  (value) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (Array.isArray(value)) return value;
    return String(value)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  },
  z.array(z.enum(TRAIL_FEATURE_VALUES)).max(20).optional(),
);

const waypointInputSchema = z.object({
  name: z.string().trim().min(1, 'Waypoint name is required').max(120),
  type: z.enum(WAYPOINT_TYPE_VALUES).optional(),
  description: z.string().trim().max(300).optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().min(-500).max(9000).nullable().optional(),
});

const elevationPointInputSchema = z.object({
  distanceKm: z.coerce.number().min(0).max(10000),
  elevationM: z.coerce.number().min(-500).max(9000),
});

const trailFeatureFields = {
  features: z.array(z.enum(TRAIL_FEATURE_VALUES)).max(20).optional(),
  waypoints: z.array(waypointInputSchema).max(100).optional(),
  elevationProfile: z.array(elevationPointInputSchema).max(500).optional(),
};

export const trailQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  difficulty: z.enum(['easy', 'moderate', 'hard', 'expert']).optional(),
  country: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  routeType: z.enum(['loop', 'out-and-back', 'point-to-point']).optional(),
  tag: z.string().trim().max(40).optional(),
  minDistance: optionalNumber(0, 10000),
  maxDistance: optionalNumber(0, 10000),
  minElevation: optionalNumber(0, 10000),
  maxElevation: optionalNumber(0, 10000),
  maxDuration: optionalNumber(0, 100000),
  lat: optionalNumber(-90, 90),
  lng: optionalNumber(-180, 180),
  radiusKm: optionalNumber(1, 2000),
  features: featureListSchema,
  sort: z
    .enum(['newest', 'rating', 'popular', 'distance-asc', 'distance-desc', 'elevation-asc', 'elevation-desc'])
    .default('newest'),
  featured: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const idOrSlugParamSchema = z.object({
  idOrSlug: z.string().trim().min(1).max(200),
});

const coordinateSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().min(-500).max(9000).nullable().optional(),
});

const uploadedImage = z.string().trim().regex(/^\/uploads\/[A-Za-z0-9._-]+$/, 'Invalid uploaded image path');
const linkSchema = z.union([z.string().trim().url(), uploadedImage, z.literal('')]);
const requiredImageSchema = z.union([z.string().trim().url(), uploadedImage]);

export const createTrailSchema = z.object({
  name: z.string().trim().min(3, 'Trail name must be at least 3 characters').max(140),
  summary: z.string().trim().max(280).optional(),
  description: z.string().trim().max(8000).optional(),
  country: z.string().trim().min(2).max(80).optional(),
  region: z.string().trim().max(80).optional(),
  difficulty: z.enum(['easy', 'moderate', 'hard', 'expert']).optional(),
  distanceKm: z.coerce.number().min(0.1, 'Distance must be at least 0.1 km').max(10000),
  elevationGainM: z.coerce.number().min(0).max(10000).optional(),
  maxAltitudeM: z.coerce.number().min(0).max(9000).optional(),
  estimatedDurationMinutes: z.coerce.number().min(1).max(100000).optional(),
  routeType: z.enum(['loop', 'out-and-back', 'point-to-point']).optional(),
  bestSeason: z.string().trim().max(120).optional(),
  permits: z.string().trim().max(500).optional(),
  gettingThere: z.string().trim().max(2000).optional(),
  safetyNotes: z.string().trim().max(2000).optional(),
  highlights: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  coordinates: z.array(coordinateSchema).max(5000).optional(),
  coverImageUrl: linkSchema.optional(),
  photos: z.array(requiredImageSchema).max(20).optional(),
  published: z.boolean().optional(),
  ...trailFeatureFields,
});

export const updateTrailSchema = z
  .object({
    name: z.string().trim().min(3).max(140).optional(),
    summary: z.string().trim().max(280).optional(),
    description: z.string().trim().max(8000).optional(),
    country: z.string().trim().min(2).max(80).optional(),
    region: z.string().trim().max(80).optional(),
    difficulty: z.enum(['easy', 'moderate', 'hard', 'expert']).optional(),
    distanceKm: z.coerce.number().min(0.1).max(10000).optional(),
    elevationGainM: z.coerce.number().min(0).max(10000).optional(),
    maxAltitudeM: z.coerce.number().min(0).max(9000).optional(),
    estimatedDurationMinutes: z.coerce.number().min(1).max(100000).optional(),
    routeType: z.enum(['loop', 'out-and-back', 'point-to-point']).optional(),
    bestSeason: z.string().trim().max(120).optional(),
    permits: z.string().trim().max(500).optional(),
    gettingThere: z.string().trim().max(2000).optional(),
    safetyNotes: z.string().trim().max(2000).optional(),
    highlights: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    coordinates: z.array(coordinateSchema).max(5000).optional(),
    coverImageUrl: linkSchema.optional(),
    photos: z.array(requiredImageSchema).max(20).optional(),
    published: z.boolean().optional(),
    ...trailFeatureFields,
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update' });

export const objectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier'),
});

export const trailIdParamSchema = z.object({
  trailId: z.string().trim().min(1).max(200),
});

export const photoUrlSchema = z.object({
  url: z.string().trim().url(),
  caption: z.string().trim().max(160).optional(),
});
