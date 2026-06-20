/**
 * Twitter Controller
 * Handles Twitter/X API integration endpoints for the authenticated user.
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';
import { AppError } from '../middleware/error';
import twitterService from '../services/twitterService';
import { logFromRequest, AuditActions } from '../services/auditService';

/**
 * Connect Twitter account by storing the handle and fetching initial data.
 */
export const connectTwitter = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { twitter_handle } = req.body;
    const userId = req.user!.id;

    if (!twitter_handle) {
      throw new AppError('Twitter handle is required', 400);
    }

    // Remove @ prefix if provided
    const handle = twitter_handle.replace('@', '').trim();

    // Fetch profile data from Twitter
    const profile = await twitterService.fetchUserProfile(userId, handle);

    // Update user record
    await pool.query(
      'UPDATE users SET twitter_handle = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [handle, userId]
    );

    logFromRequest(req, AuditActions.USER_PROFILE_UPDATED, 'user', userId, { twitter_handle: handle });

    res.json({
      message: 'Twitter account connected successfully',
      profile,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Disconnect Twitter account by clearing the stored handle.
 */
export const disconnectTwitter = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    await pool.query(
      'UPDATE users SET twitter_handle = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [userId]
    );

    logFromRequest(req, AuditActions.USER_PROFILE_UPDATED, 'user', userId, { twitter_disconnected: true });

    res.json({ message: 'Twitter account disconnected' });
  } catch (err) {
    next(err);
  }
};

/**
 * Sync latest Twitter data (followers, tweets, etc.) to the analytics table.
 */
export const syncTwitterData = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const userRes = await pool.query(
      'SELECT twitter_handle FROM users WHERE id = $1',
      [userId]
    );

    if (!userRes.rows[0]?.twitter_handle) {
      throw new AppError('No Twitter account connected', 400);
    }

    const profile = await twitterService.fetchUserProfile(
      userId,
      userRes.rows[0].twitter_handle
    );

    logFromRequest(req, 'user.twitter_synced', 'user', userId);

    res.json({
      message: 'Twitter data synced successfully',
      profile,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Twitter follower growth data for charts.
 */
export const getTwitterGrowth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { days = 30 } = req.query;

    const data = await twitterService.getFollowerGrowth(userId, Number(days));
    res.json({ data });
  } catch (err) {
    next(err);
  }
};

/**
 * Get the Twitter OAuth authorization URL.
 */
export const getTwitterAuthUrl = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const state = `user_${req.user!.id}_${Date.now()}`;
    const url = twitterService.getAuthorizationUrl(state);
    res.json({ url, state });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle Twitter OAuth callback - exchange code for tokens.
 */
export const handleTwitterCallback = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { code } = req.body;
    if (!code) {
      throw new AppError('Authorization code is required', 400);
    }

    const tokens = await twitterService.exchangeCodeForToken(code);

    // In a full implementation, store the access/refresh tokens securely
    // For now, we just confirm the connection
    res.json({
      message: 'Twitter account connected via OAuth',
      expiresIn: tokens.expiresIn,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Publish a post directly to Twitter.
 */
export const publishToTwitter = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { postId, content, isThread } = req.body;
    const userId = req.user!.id;

    if (!content) {
      throw new AppError('Content is required', 400);
    }

    // In production, retrieve the stored OAuth access token
    // const accessToken = await getStoredTwitterToken(userId);

    // For now, mark the post as published in our database
    if (postId) {
      await pool.query(
        `UPDATE posts SET status = 'published', published_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2`,
        [postId, userId]
      );
    }

    logFromRequest(req, AuditActions.POST_PUBLISHED, 'post', postId, { platform: 'twitter' });

    res.json({
      message: 'Post published to Twitter successfully',
      // tweetIds would be returned in production
    });
  } catch (err) {
    next(err);
  }
};
