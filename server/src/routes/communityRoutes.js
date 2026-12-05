import { Router } from 'express';
import {
  createCommunityArea,
  listCommunityAreas,
} from '../controllers/communityController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listCommunityAreas);
router.post('/', protect, requireRole('coordinator'), createCommunityArea);

export default router;
