import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';
import { AppError } from '../middleware/error';

export const getAllUsers = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 20, search, tier, sort = 'created_at', order = 'DESC' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (email ILIKE $${paramIndex} OR username ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (tier) {
      whereClause += ` AND subscription_tier = $${paramIndex}`;
      params.push(tier);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM users ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const allowedSorts = ['created_at', 'email', 'subscription_tier', 'id'];
    const sortCol = allowedSorts.includes(sort as string) ? sort : 'created_at';
    const sortOrder = (order as string).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const result = await pool.query(
      `SELECT id, email, username, full_name, subscription_tier, subscription_status,
              ai_credits_used, ai_credits_limit, email_verified, is_active, last_login, created_at
       FROM users ${whereClause}
       ORDER BY ${sortCol} ${sortOrder}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, Number(limit), offset]
    );

    res.json({
      users: result.rows,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

export const getUserById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT id, email, username, full_name, bio, avatar_url, twitter_handle,
              subscription_tier, subscription_status, ai_credits_used, ai_credits_limit,
              email_verified, role, is_active, last_login, created_at
       FROM users WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const postsCount = await pool.query(
      'SELECT COUNT(*) FROM posts WHERE user_id = $1',
      [id]
    );

    res.json({ user: result.rows[0], postsCount: postsCount.rows[0].count });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['user', 'admin', 'moderator'].includes(role)) {
      throw new AppError('Invalid role', 400);
    }

    const result = await pool.query(
      'UPDATE users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, email, role',
      [role, id]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

export const toggleUserActive = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE users SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, email, is_active',
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

export const getAdminStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userStats = await pool.query(`
      SELECT
        COUNT(*) as total_users,
        COUNT(CASE WHEN subscription_tier = 'free' THEN 1 END) as free_users,
        COUNT(CASE WHEN subscription_tier = 'pro' THEN 1 END) as pro_users,
        COUNT(CASE WHEN subscription_tier = 'enterprise' THEN 1 END) as enterprise_users,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_users,
        COUNT(CASE WHEN email_verified = true THEN 1 END) as verified_users
      FROM users
    `);

    const postStats = await pool.query(`
      SELECT
        COUNT(*) as total_posts,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as published_posts,
        COUNT(CASE WHEN is_ai_generated = true THEN 1 END) as ai_posts,
        SUM(impressions) as total_impressions,
        AVG(engagement_score) as avg_engagement
      FROM posts
    `);

    const revenue = await pool.query(`
      SELECT
        subscription_tier,
        COUNT(*) as count,
        CASE
          WHEN subscription_tier = 'pro' THEN COUNT(*) * 29
          WHEN subscription_tier = 'enterprise' THEN COUNT(*) * 99
          ELSE 0
        END as monthly_revenue
      FROM users
      WHERE subscription_tier != 'free' AND subscription_status = 'active'
      GROUP BY subscription_tier
    `);

    const totalRevenue = revenue.rows.reduce((sum: number, row: any) => sum + Number(row.monthly_revenue), 0);

    res.json({
      users: userStats.rows[0],
      posts: postStats.rows[0],
      revenue: { byPlan: revenue.rows, totalMonthly: totalRevenue },
    });
  } catch (err) {
    next(err);
  }
};

export const getAuditLogs = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 50, user_id, action } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (user_id) {
      whereClause += ` AND user_id = $${paramIndex++}`;
      params.push(user_id);
    }

    if (action) {
      whereClause += ` AND action = $${paramIndex++}`;
      params.push(action);
    }

    const result = await pool.query(
      `SELECT * FROM audit_logs ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, Number(limit), offset]
    );

    res.json({ logs: result.rows });
  } catch (err) {
    next(err);
  }
};
