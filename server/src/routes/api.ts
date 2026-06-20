import { Router } from 'express';
import { body } from 'express-validator';
import {
  register, login, getMe, updateProfile, changePassword,
  forgotPassword, resetPassword, verifyEmail, deleteAccount,
} from '../controllers/authController';
import {
  createPost, getPosts, getPostById, updatePost, deletePost,
  generateAIContent, generateAIHooks, improveContentAI,
  analyzeContentSentiment, getPostStats,
} from '../controllers/postController';
import {
  createSubscription, getSubscription, createPortal,
  cancelSub, getBillingHistory, getPlansHandler,
} from '../controllers/subController';
import {
  getNotifications, markAsRead, markAllAsRead, deleteNotification,
} from '../controllers/notificationController';
import {
  getDashboardStats, getEngagementOverTime, getTopPosts,
  getPlatformBreakdown, exportAnalytics,
} from '../controllers/analyticsController';
import {
  authenticate, requireSubscription, requireRole,
} from '../middleware/auth';
import { authRateLimiter, aiRateLimiter } from '../middleware/rateLimit';
import { handleValidationErrors } from '../middleware/validate';

const router = Router();

// Auth routes
router.post('/auth/register',
  authRateLimiter,
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('username').optional().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  handleValidationErrors,
  register
);
router.post('/auth/login', authRateLimiter, login);
router.get('/auth/me', authenticate, getMe);
router.patch('/auth/profile', authenticate, updateProfile);
router.patch('/auth/password', authenticate, changePassword);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.post('/auth/verify-email', verifyEmail);
router.delete('/auth/account', authenticate, deleteAccount);

// Post routes
router.post('/posts', authenticate, createPost);
router.get('/posts', authenticate, getPosts);
router.get('/posts/stats', authenticate, getPostStats);
router.get('/posts/:id', authenticate, getPostById);
router.patch('/posts/:id', authenticate, updatePost);
router.delete('/posts/:id', authenticate, deletePost);

// AI routes (require subscription)
router.post('/ai/generate', authenticate, requireSubscription('pro'), aiRateLimiter, generateAIContent);
router.post('/ai/hooks', authenticate, requireSubscription('pro'), aiRateLimiter, generateAIHooks);
router.post('/ai/improve', authenticate, requireSubscription('pro'), aiRateLimiter, improveContentAI);
router.post('/ai/analyze', authenticate, requireSubscription('pro'), analyzeContentSentiment);

// Subscription routes
router.get('/subscriptions/plans', getPlansHandler);
router.post('/subscriptions/create', authenticate, createSubscription);
router.get('/subscriptions', authenticate, getSubscription);
router.post('/subscriptions/portal', authenticate, createPortal);
router.post('/subscriptions/cancel', authenticate, cancelSub);
router.get('/subscriptions/history', authenticate, getBillingHistory);

// Notification routes
router.get('/notifications', authenticate, getNotifications);
router.patch('/notifications/:id/read', authenticate, markAsRead);
router.patch('/notifications/read-all', authenticate, markAllAsRead);
router.delete('/notifications/:id', authenticate, deleteNotification);

// Analytics routes
router.get('/analytics/dashboard', authenticate, getDashboardStats);
router.get('/analytics/engagement', authenticate, getEngagementOverTime);
router.get('/analytics/top-posts', authenticate, getTopPosts);
router.get('/analytics/platforms', authenticate, getPlatformBreakdown);
router.get('/analytics/export', authenticate, exportAnalytics);

export default router;
