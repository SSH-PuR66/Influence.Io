import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';
import { AppError } from '../middleware/error';

export const getDashboardStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const userResult = await pool.query(
      'SELECT subscription_tier, created_at FROM users WHERE id = $1',
      [userId]
    );

    const postsResult = await pool.query(
      `SELECT
        COUNT(*) as total_posts,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as published,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as drafts,
        COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled,
        AVG(engagement_score) as avg_engagement,
        SUM(likes) as total_likes,
        SUM(retweets) as total_retweets,
        SUM(impressions) as total_impressions
       FROM posts WHERE user_id = $1`,
      [userId]
    );

    const recentActivity = await pool.query(
      `SELECT id, title, status, platform, created_at
       FROM posts WHERE user_id = $1
       ORDER BY created_at DESC LIMIT 5`,
      [userId]
    );

    const aiCredits = await pool.query(
      'SELECT ai_credits_used, ai_credits_limit FROM users WHERE id = $1',
      [userId]
    );

    res.json({
      user: userResult.rows[0],
      stats: postsResult.rows[0],
      recentActivity: recentActivity.rows,
      aiCredits: aiCredits.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const getEngagementOverTime = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { days = 30 } = req.query;

    const result = await pool.query(
      `SELECT
        DATE(created_at) as date,
        COUNT(*) as posts,
        SUM(impressions) as impressions,
        SUM(likes) as likes,
        SUM(retweets) as retweets,
        SUM(replies) as replies
       FROM posts
       WHERE user_id = $1
         AND created_at >= CURRENT_DATE - INTERVAL '${Number(days)} days'
         AND status = 'published'
       GROUP BY DATE(created_at)
       ORDER BY date`,
      [userId]
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
};

export const getTopPosts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { limit = 10 } = req.query;

    const result = await pool.query(
      `SELECT id, title, content, platform, status,
              engagement_score, impressions, likes, retweets, replies, bookmarks,
              created_at
       FROM posts
       WHERE user_id = $1 AND status = 'published'
       ORDER BY engagement_score DESC
       LIMIT $2`,
      [userId, Number(limit)]
    );

    res.json({ posts: result.rows });
  } catch (err) {
    next(err);
  }
};

export const getPlatformBreakdown = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const result = await pool.query(
      `SELECT
        platform,
        COUNT(*) as posts,
        SUM(impressions) as impressions,
        SUM(likes) as likes,
        AVG(engagement_score) as avg_engagement
       FROM posts
       WHERE user_id = $1
       GROUP BY platform`,
      [userId]
    );

    res.json({ platforms: result.rows });
  } catch (err) {
    next(err);
  }
};

export const exportAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { format = 'json' } = req.query;

    const result = await pool.query(
      `SELECT id, title, content, platform, status, engagement_score,
              impressions, likes, retweets, replies, bookmarks,
              is_ai_generated, created_at, published_at
       FROM posts
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    if (format === 'csv') {
      const headers = ['ID', 'Title', 'Platform', 'Status', 'Engagement Score', 'Impressions', 'Likes', 'Retweets', 'Replies', 'Bookmarks', 'AI Generated', 'Created At', 'Published At'];
      const rows = result.rows.map((row: any) => [
        row.id,
        `"${(row.title || '').replace(/"/g, '""')}"`,
        row.platform,
        row.status,
        row.engagement_score,
        row.impressions,
        row.likes,
        row.retweets,
        row.replies,
        row.bookmarks,
        row.is_ai_generated,
        row.created_at,
        row.published_at || '',
      ]);

      const csv = [headers.join(','), ...rows.map((r: any[]) => r.join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=analytics-export.csv');
      return res.send(csv);
    }

    res.json({ posts: result.rows, exportedAt: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
};
