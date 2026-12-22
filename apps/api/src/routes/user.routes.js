import { Router } from 'express';
import { getMyTrails, getProfile } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectIdParamSchema } from '../validators/trail.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/me/trails', requireAuth, asyncHandler(getMyTrails));
router.get('/:id', validate({ params: objectIdParamSchema }), asyncHandler(getProfile));

export default router;
