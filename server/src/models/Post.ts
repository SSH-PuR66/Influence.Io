import pool from '../config/database';

export interface IPost {
  id: number;
  user_id: number;
  title: string | null;
  content: string;
  platform: 'twitter' | 'linkedin' | 'instagram';
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  scheduled_at: Date | null;
  published_at: Date | null;
  engagement_score: number;
  impressions: number;
  likes: number;
  retweets: number;
  replies: number;
  bookmarks: number;
  thread_count: number;
  tags: string[] | null;
  is_ai_generated: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreatePostDTO {
  user_id: number;
  title?: string;
  content: string;
  platform?: string;
  status?: string;
  scheduled_at?: Date;
  tags?: string[];
  thread_count?: number;
  is_ai_generated?: boolean;
}

export class PostModel {
  static async findById(id: number): Promise<IPost | null> {
    const result = await pool.query('SELECT * FROM posts WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(userId: number, options?: { status?: string; limit?: number; offset?: number }): Promise<{ posts: IPost[]; total: number }> {
    let whereClause = 'WHERE user_id = $1';
    const params: any[] = [userId];
    let paramIndex = 2;

    if (options?.status) {
      whereClause += ` AND status = $${paramIndex++}`;
      params.push(options.status);
    }

    const countResult = await pool.query(`SELECT COUNT(*) FROM posts ${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    const limit = options?.limit || 20;
    const offset = options?.offset || 0;

    const result = await pool.query(
      `SELECT * FROM posts ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    return { posts: result.rows, total };
  }

  static async create(data: CreatePostDTO): Promise<IPost> {
    const result = await pool.query(
      `INSERT INTO posts (user_id, title, content, platform, status, scheduled_at, tags, thread_count, is_ai_generated)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        data.user_id, data.title || null, data.content, data.platform || 'twitter',
        data.status || 'draft', data.scheduled_at || null, data.tags || null,
        data.thread_count || 1, data.is_ai_generated || false,
      ]
    );
    return result.rows[0];
  }

  static async update(id: number, userId: number, data: Partial<IPost>): Promise<IPost | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && key !== 'id' && key !== 'user_id' && key !== 'created_at') {
        fields.push(`${key} = $${paramIndex++}`);
        values.push(value);
      }
    }

    if (fields.length === 0) return await this.findById(id);

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id, userId);

    const result = await pool.query(
      `UPDATE posts SET ${fields.join(', ')} WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async delete(id: number, userId: number): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM posts WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return result.rowCount > 0;
  }

  static async getStats(userId: number) {
    const result = await pool.query(
      `SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as published,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as drafts,
        COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled,
        SUM(impressions) as total_impressions,
        SUM(likes) as total_likes
       FROM posts WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0];
  }
}
