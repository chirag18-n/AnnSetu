import { Router } from 'express';
import {
  acceptTask,
  listAvailableTasks,
  listMyTasks,
  updateTaskStatus,
} from '../controllers/taskController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/available', protect, requireRole('volunteer', 'coordinator'), listAvailableTasks);
router.get('/mine', protect, requireRole('volunteer', 'coordinator'), listMyTasks);
router.patch('/:id/accept', protect, requireRole('volunteer'), acceptTask);
router.patch('/:id/status', protect, requireRole('volunteer', 'coordinator'), updateTaskStatus);

export default router;
