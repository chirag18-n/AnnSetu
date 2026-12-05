import { Router } from 'express';
import {
  assignVolunteer,
  claimDonation,
  approveCommunityDistribution,
  createDonation,
  declineDonation,
  getDonationById,
  getSuggestedDestinations,
  listDonations,
  listMyClaims,
  listMyDonations,
  updateDonationStatus,
} from '../controllers/donationController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Static routes MUST be registered before parameterized :id routes
router.get('/mine', protect, requireRole('donor', 'coordinator'), listMyDonations);
router.get('/my-claims', protect, requireRole('ngo', 'coordinator'), listMyClaims);

router.get('/', protect, listDonations);
router.post(
  '/',
  protect,
  requireRole('donor', 'coordinator'),
  upload.single('foodImage'),
  createDonation
);

router.get('/:id/suggested-destinations', protect, getSuggestedDestinations);
router.get('/:id', protect, getDonationById);

router.patch('/:id/claim', protect, requireRole('ngo'), claimDonation);
router.patch('/:id/decline', protect, requireRole('ngo'), declineDonation);
router.patch('/:id/assign', protect, requireRole('ngo', 'coordinator'), assignVolunteer);
router.patch('/:id/status', protect, updateDonationStatus);
router.post(
  '/:id/community-distribution',
  protect,
  requireRole('coordinator'),
  approveCommunityDistribution
);

export default router;
