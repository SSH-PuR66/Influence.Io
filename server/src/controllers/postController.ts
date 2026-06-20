import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';
import { AppError } from '../middleware/error';
import { generateThread, generateHook, improveContent, analyzeSentiment } from '../services/aiService';

export const createPost = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { title, content, platform, status, scheduled_at, tags, thread_count, is_ai_generated } = req.body;
    const userId = req.user!.id;

    if (!content || content.trim().length === 0) {
      throw new AppError('Content is required', 400);
    }

    const result = await pool.query(
      `INSERT INTO posts (user_id, title, content, platform, status, scheduled_at, tags, thread_count, is_ai_generated)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, title || null, content, platform || 'twitter', status || 'draft', scheduled_at || null, tags || null, thread_count || 1, is_ai_generated || false]
    );

    // Create notification
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message)
       VALUES ($1, 'post', 'Post Created', 'Your post has been saved as a draft.')`,
      [userId]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

export const getPosts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const { status, platform, page = 1, limit = 20, sort = 'created_at', order = 'DESC' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE user_id = $1';
    const params: any[] = [userId];
    let paramIndex = 2;

    if (status) {
      whereClause += ` AND status = $${paramIndex++}`;
      params.push(status);
    }

    if (platform) {
      whereClause += ` AND platform = $${paramIndex++}`;
      params.push(platform);
    }

    const allowedSorts = ['created_at', 'updated_at', 'engagement_score', 'scheduled_at'];
    const sortCol = allowedSorts.includes(sort as string) ? sort : 'created_at';
    const sortOrder = (order as string).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const countResult = await pool.query(`SELECT COUNT(*) FROM posts ${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT * FROM posts ${whereClause} ORDER BY ${sortCol} ${sortOrder} LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, Number(limit), offset]
    );

    res.json({
      posts: result.rows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getPostById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const result = await pool.query(
      'SELECT * FROM posts WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('Post not found', 404);
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

export const updatePost = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const { title, content, platform, status, scheduled_at, tags } = req.body;

    const result = await pool.query(
      `UPDATE posts
       SET title = COALESCE($1, title),
           content = COALESCE($2, content),
           platform = COALESCE($3, platform),
           status = COALESCE($4, status),
           scheduled_at = COALESCE($5, scheduled_at),
           tags = COALESCE($6, tags),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [title, content, platform, status, scheduled_at, tags, id, userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('Post not found', 404);
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

export const deletePost = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const result = await pool.query(
      'DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('Post not found', 404);
    }

    res.json({ message: 'Post deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const generateAIContent = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { topic, tone } = req.body;
    const userId = req.user!.id;

    if (!topic) {
      throw new AppError('Topic is required', 400);
    }

    const content = await generateThread(topic, tone, userId);
    res.json({ content });
  } catch (err) {
    next(err);
  }
};

export const generateAIHooks = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { topic } = req.body;
    const userId = req.user!.id;

    if (!topic) {
      throw new AppError('Topic is required', 400);
    }

    const hooks = await generateHook(topic, userId);
    res.json({ hooks });
  } catch (err) {
    next(err);
  }
};

export const improveContentAI = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { content } = req.body;
    const userId = req.user!.id;

    if (!content) {
      throw new AppError('Content is required', 400);
    }

    const improved = await improveContent(content, userId);
    res.json({ content: improved });
  } catch (err) {
    next(err);
  }
};

export const analyzeContentSentiment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { content } = req.body;

    if (!content) {
      throw new AppError('Content is required', 400);
    }

    const analysis = await analyzeSentiment(content);
    res.json(analysis);
  } catch (err) {
    next(err);
  }
};

export const getPostStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const result = await pool.query(
      `SELECT
        COUNT(*) as total_posts,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as published_posts,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_posts,
        COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled_posts,
        SUM(impressions) as total_impressions,
        SUM(likes) as total_likes,
        SUM(retweets) as total_retweets,
        SUM(replies) as total_replies,
        SUM(bookmarks) as total_bookmarks,
        COUNT(CASE WHEN is_ai_generated = true THEN 1 END) as ai_generated_posts
       FROM posts
       WHERE user_id = $1`,
      [userId]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};
