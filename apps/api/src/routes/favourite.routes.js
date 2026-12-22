import { Router } from 'express';
import { add, list, remove } from '../controllers/favourite.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth);

const trailIdParams = z.object({
  trailId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid trail identifier'),
});

router.get('/', asyncHandler(list));
router.put('/:trailId', validate({ params: trailIdParams }), asyncHandler(add));
router.delete('/:trailId', validate({ params: trailIdParams }), asyncHandler(remove));

export default router;
