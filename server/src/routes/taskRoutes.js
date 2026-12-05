import { Router } from 'express';
import { acceptTask, listTasks, updateTaskStatus } from '../controllers/taskController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, listTasks);
router.post('/:id/accept', protect, requireRole('volunteer'), acceptTask);
router.patch('/:id/status', protect, requireRole('volunteer', 'coordinator'), updateTaskStatus);

export default router;
