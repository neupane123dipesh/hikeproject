import { Router } from 'express';
import { getHealthStatus } from '../controllers/health.controller.js';

const router = Router();

router.get('/', (req, res) => {
  res.status(200).json(getHealthStatus());
});

export default router;
