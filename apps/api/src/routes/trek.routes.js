import { Router } from 'express';
import { active, complete, getOne, sos, start, update } from '../controllers/trek.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  activeTrekQuerySchema,
  completeTrekSchema,
  sosSchema,
  startTrekSchema,
  updateTrekSchema,
} from '../validators/trek.validators.js';
import { objectIdParamSchema } from '../validators/trail.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth);

router.get('/active', validate({ query: activeTrekQuerySchema }), asyncHandler(active));
router.post('/', validate({ body: startTrekSchema }), asyncHandler(start));
router.get('/:id', validate({ params: objectIdParamSchema }), asyncHandler(getOne));
router.patch(
  '/:id',
  validate({ params: objectIdParamSchema, body: updateTrekSchema }),
  asyncHandler(update),
);
router.post(
  '/:id/complete',
  validate({ params: objectIdParamSchema, body: completeTrekSchema }),
  asyncHandler(complete),
);
router.post(
  '/:id/sos',
  validate({ params: objectIdParamSchema, body: sosSchema }),
  asyncHandler(sos),
);

export default router;
