import { Router } from 'express';
import {
  getAllUsers, getUserById, updateUserRole,
  toggleUserActive, getAdminStats, getAuditLogs,
} from '../controllers/adminController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// All admin routes require admin role
router.use(authenticate, requireRole('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/toggle-active', toggleUserActive);
router.get('/audit-logs', getAuditLogs);

export default router;
