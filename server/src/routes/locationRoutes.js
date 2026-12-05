import { Router } from 'express';
import {
  createCommunityArea,
  listCommunityAreas,
  listNearbyLocations,
  listNgoLocations,
} from '../controllers/locationController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/ngos', listNgoLocations);
router.get('/communities', listCommunityAreas);
router.get('/nearby', listNearbyLocations);
router.post('/communities', protect, requireRole('coordinator'), createCommunityArea);

export default router;
