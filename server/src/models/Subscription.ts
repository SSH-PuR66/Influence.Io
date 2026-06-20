import pool from '../config/database';

export interface ISubscription {
  id: number;
  user_id: number;
  stripe_subscription_id: string;
  stripe_price_id: string;
  status: 'inactive' | 'active' | 'canceled' | 'past_due' | 'trialing';
  current_period_start: Date;
  current_period_end: Date;
  cancel_at_period_end: boolean;
  amount: number;
  currency: string;
  created_at: Date;
  updated_at: Date;
}

export class SubscriptionModel {
  static async findByUserId(userId: number): Promise<ISubscription | null> {
    const result = await pool.query(
      'SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    return result.rows[0] || null;
  }

  static async create(data: {
    user_id: number;
    stripe_subscription_id: string;
    stripe_price_id: string;
    status: string;
    current_period_start: Date;
    current_period_end: Date;
    amount: number;
    currency: string;
  }): Promise<ISubscription> {
    const result = await pool.query(
      `INSERT INTO subscriptions (user_id, stripe_subscription_id, stripe_price_id, status, current_period_start, current_period_end, amount, currency)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [data.user_id, data.stripe_subscription_id, data.stripe_price_id, data.status,
       data.current_period_start, data.current_period_end, data.amount, data.currency]
    );
    return result.rows[0];
  }

  static async updateStatus(subscriptionId: string, status: string): Promise<ISubscription | null> {
    const result = await pool.query(
      `UPDATE subscriptions SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE stripe_subscription_id = $2
       RETURNING *`,
      [status, subscriptionId]
    );
    return result.rows[0] || null;
  }

  static async getActiveCount(): Promise<number> {
    const result = await pool.query(
      "SELECT COUNT(*) FROM subscriptions WHERE status = 'active'"
    );
    return parseInt(result.rows[0].count);
  }

  static async getRevenue(): Promise<{ total: number; byPlan: Array<{ plan: string; revenue: number }> }> {
    const result = await pool.query(`
      SELECT u.subscription_tier as plan, COUNT(*) * s.amount as revenue
      FROM subscriptions s
      JOIN users u ON s.user_id = u.id
      WHERE s.status = 'active'
      GROUP BY u.subscription_tier, s.amount
    `);

    const total = result.rows.reduce((sum: number, row: any) => sum + Number(row.revenue), 0);
    return { total, byPlan: result.rows };
  }
}
