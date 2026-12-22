import { Router } from 'express';
import { create, list, remove, update } from '../controllers/activity.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createActivitySchema, updateActivitySchema } from '../validators/activity.validators.js';
import { objectIdParamSchema } from '../validators/trail.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(list));
router.post('/', validate({ body: createActivitySchema }), asyncHandler(create));
router.patch('/:id', validate({ params: objectIdParamSchema, body: updateActivitySchema }), asyncHandler(update));
router.delete('/:id', validate({ params: objectIdParamSchema }), asyncHandler(remove));

export default router;
