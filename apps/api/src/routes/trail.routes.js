import { Router } from 'express';
import {
  create,
  featured,
  getOne,
  gpx,
  list,
  meta,
  remove,
  removePhoto,
  update,
  uploadPhoto,
} from '../controllers/trail.controller.js';
import { list as listReviews, remove as removeReview, upsert as upsertReview } from '../controllers/review.controller.js';
import { create as createReport, list as listReports, remove as removeReport } from '../controllers/report.controller.js';
import { weather } from '../controllers/weather.controller.js';
import { trailGuide } from '../controllers/guide.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createTrailSchema,
  idOrSlugParamSchema,
  objectIdParamSchema,
  trailQuerySchema,
  updateTrailSchema,
} from '../validators/trail.validators.js';
import { reviewIdParamSchema, reviewSchema } from '../validators/review.validators.js';
import { reportParamsSchema, reportSchema } from '../validators/report.validators.js';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const photoRemovalSchema = z.object({
  photoUrl: z.string().trim().min(1).max(500),
});

router.get('/', validate({ query: trailQuerySchema }), asyncHandler(list));
router.get('/featured', asyncHandler(featured));
router.get('/meta', asyncHandler(meta));

router.get('/:idOrSlug/reviews', optionalAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(listReviews));
router.post(
  '/:idOrSlug/reviews',
  requireAuth,
  validate({ params: idOrSlugParamSchema, body: reviewSchema }),
  asyncHandler(upsertReview),
);
router.delete(
  '/:idOrSlug/reviews/:reviewId',
  requireAuth,
  validate({
    params: z.object({
      idOrSlug: z.string().trim().min(1).max(200),
      reviewId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid review identifier'),
    }),
  }),
  asyncHandler(removeReview),
);

router.get('/:idOrSlug/reports', optionalAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(listReports));
router.post(
  '/:idOrSlug/reports',
  requireAuth,
  validate({ params: idOrSlugParamSchema, body: reportSchema }),
  asyncHandler(createReport),
);
router.delete(
  '/:idOrSlug/reports/:reportId',
  requireAuth,
  validate({ params: reportParamsSchema }),
  asyncHandler(removeReport),
);
router.get('/:idOrSlug/weather', optionalAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(weather));
router.get('/:idOrSlug/guide', optionalAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(trailGuide));
router.get('/:idOrSlug/gpx', optionalAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(gpx));

router.get('/:idOrSlug', optionalAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(getOne));
router.post('/', requireAuth, validate({ body: createTrailSchema }), asyncHandler(create));
router.patch('/:idOrSlug', requireAuth, validate({ params: idOrSlugParamSchema, body: updateTrailSchema }), asyncHandler(update));
router.delete('/:idOrSlug', requireAuth, validate({ params: idOrSlugParamSchema }), asyncHandler(remove));
router.post(
  '/:idOrSlug/photos',
  requireAuth,
  validate({ params: idOrSlugParamSchema }),
  uploadImage.single('photo'),
  asyncHandler(uploadPhoto),
);
router.delete(
  '/:idOrSlug/photos',
  requireAuth,
  validate({ params: idOrSlugParamSchema, body: photoRemovalSchema }),
  asyncHandler(removePhoto),
);

export default router;
