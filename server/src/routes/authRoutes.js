import { Router } from 'express';
import {
  getMe,
  listUsers,
  login,
  register,
  updateVerificationStatus,
} from '../controllers/authController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/users', protect, requireRole('coordinator'), listUsers);
router.patch('/users/:id/verification', protect, requireRole('coordinator'), updateVerificationStatus);

export default router;
