import { Router } from 'express';
import {
  approveCommunityRoute,
  claimDonation,
  createDonation,
  declineDonation,
  escalateToCommunity,
  getDonationById,
  listDonations,
} from '../controllers/donationController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', protect, listDonations);
router.get('/:id', protect, getDonationById);
router.post(
  '/',
  protect,
  requireRole('donor', 'coordinator'),
  upload.single('foodImage'),
  createDonation
);
router.post('/:id/claim', protect, requireRole('ngo'), claimDonation);
router.post('/:id/decline', protect, requireRole('ngo'), declineDonation);
router.post(
  '/:id/escalate-community',
  protect,
  requireRole('donor', 'ngo', 'coordinator'),
  escalateToCommunity
);
router.post(
  '/:id/approve-community',
  protect,
  requireRole('coordinator'),
  approveCommunityRoute
);

export default router;
