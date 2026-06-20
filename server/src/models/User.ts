import pool from '../config/database';

export interface IUser {
  id: number;
  email: string;
  username: string | null;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  twitter_handle: string | null;
  stripe_customer_id: string | null;
  subscription_tier: 'free' | 'pro' | 'enterprise';
  subscription_status: 'inactive' | 'active' | 'canceled' | 'past_due';
  current_period_end: Date | null;
  ai_credits_used: number;
  ai_credits_limit: number;
  email_verified: boolean;
  role: 'user' | 'admin' | 'moderator';
  last_login: Date | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserDTO {
  email: string;
  password_hash: string;
  username?: string;
  full_name?: string;
}

export interface UpdateUserDTO {
  username?: string;
  full_name?: string;
  bio?: string;
  avatar_url?: string;
  twitter_handle?: string;
}

export class UserModel {
  static async findById(id: number): Promise<IUser | null> {
    const result = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByEmail(email: string): Promise<IUser | null> {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }

  static async create(data: CreateUserDTO): Promise<IUser> {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, username, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.email, data.password_hash, data.username || null, data.full_name || null]
    );
    return result.rows[0];
  }

  static async update(id: number, data: UpdateUserDTO): Promise<IUser | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        fields.push(`${key} = $${paramIndex++}`);
        values.push(value);
      }
    }

    if (fields.length === 0) return await this.findById(id);

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM users WHERE id = $1',
      [id]
    );
    return result.rowCount > 0;
  }

  static async count(filter?: { tier?: string; active?: boolean }): Promise<number> {
    let query = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filter?.tier) {
      query += ` AND subscription_tier = $${paramIndex++}`;
      params.push(filter.tier);
    }

    if (filter?.active !== undefined) {
      query += ` AND is_active = $${paramIndex++}`;
      params.push(filter.active);
    }

    const result = await pool.query(query, params);
    return parseInt(result.rows[0].count);
  }
}
