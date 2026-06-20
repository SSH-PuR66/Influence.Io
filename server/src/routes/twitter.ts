import { Router } from 'express';
import {
  connectTwitter, disconnectTwitter, syncTwitterData,
  getTwitterGrowth, getTwitterAuthUrl, handleTwitterCallback,
  publishToTwitter,
} from '../controllers/twitterController';
import { authenticate, requireSubscription } from '../middleware/auth';

const router = Router();

// All Twitter routes require authentication
router.use(authenticate);

// Connect/disconnect
router.post('/connect', connectTwitter);
router.post('/disconnect', disconnectTwitter);
router.get('/auth-url', getTwitterAuthUrl);
router.post('/callback', handleTwitterCallback);

// Sync data
router.post('/sync', syncTwitterData);
router.get('/growth', getTwitterGrowth);

// Publishing (Pro+ feature)
router.post('/publish', requireSubscription('pro'), publishToTwitter);

export default router;
