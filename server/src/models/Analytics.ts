import pool from '../config/database';

export interface IAnalytics {
  id: number;
  user_id: number;
  date: string;
  followers: number;
  following: number;
  tweets: number;
  impressions: number;
  profile_visits: number;
  mentions: number;
  created_at: Date;
}

export class AnalyticsModel {
  /**
   * Record or update daily analytics snapshot for a user.
   */
  static async upsertDailySnapshot(data: {
    userId: number;
    date: string;
    followers: number;
    following: number;
    tweets: number;
    impressions: number;
    profileVisits: number;
    mentions: number;
  }): Promise<IAnalytics> {
    const result = await pool.query(
      `INSERT INTO analytics (user_id, date, followers, following, tweets, impressions, profile_visits, mentions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (user_id, date) DO UPDATE SET
         followers = EXCLUDED.followers,
         following = EXCLUDED.following,
         tweets = EXCLUDED.tweets,
         impressions = EXCLUDED.impressions,
         profile_visits = EXCLUDED.profile_visits,
         mentions = EXCLUDED.mentions
       RETURNING *`,
      [
        data.userId, data.date, data.followers, data.following,
        data.tweets, data.impressions, data.profileVisits, data.mentions,
      ]
    );
    return result.rows[0];
  }

  /**
   * Get analytics for a date range for a specific user.
   */
  static async getByDateRange(
    userId: number,
    startDate: string,
    endDate: string
  ): Promise<IAnalytics[]> {
    const result = await pool.query(
      `SELECT * FROM analytics
       WHERE user_id = $1 AND date BETWEEN $2 AND $3
       ORDER BY date ASC`,
      [userId, startDate, endDate]
    );
    return result.rows;
  }

  /**
   * Get the most recent analytics entry for a user.
   */
  static async getLatest(userId: number): Promise<IAnalytics | null> {
    const result = await pool.query(
      'SELECT * FROM analytics WHERE user_id = $1 ORDER BY date DESC LIMIT 1',
      [userId]
    );
    return result.rows[0] || null;
  }

  /**
   * Calculate aggregated stats for a date range.
   */
  static async getAggregatedStats(
    userId: number,
    days: number = 30
  ): Promise<{
    totalImpressions: number;
    totalProfileVisits: number;
    totalMentions: number;
    avgFollowers: number;
    followerGrowth: number;
    engagementRate: number;
    bestDay: { date: string; impressions: number } | null;
  }> {
    const result = await pool.query(
      `SELECT
         COALESCE(SUM(impressions), 0) as total_impressions,
         COALESCE(SUM(profile_visits), 0) as total_profile_visits,
         COALESCE(SUM(mentions), 0) as total_mentions,
         COALESCE(AVG(followers), 0) as avg_followers,
         (MAX(followers) - MIN(followers)) as follower_growth
       FROM analytics
       WHERE user_id = $1
         AND date >= CURRENT_DATE - ($2 || ' days')::interval`,
      [userId, days]
    );

    const bestDayResult = await pool.query(
      `SELECT date, impressions FROM analytics
       WHERE user_id = $1
         AND date >= CURRENT_DATE - ($2 || ' days')::interval
       ORDER BY impressions DESC LIMIT 1`,
      [userId, days]
    );

    const row = result.rows[0];
    const totalImpressions = Number(row.total_impressions);
    const totalProfileVisits = Number(row.total_profile_visits);
    const followerGrowth = Number(row.follower_growth);

    return {
      totalImpressions,
      totalProfileVisits,
      totalMentions: Number(row.total_mentions),
      avgFollowers: Math.round(Number(row.avg_followers)),
      followerGrowth,
      engagementRate: totalImpressions > 0
        ? ((totalProfileVisits + Number(row.total_mentions)) / totalImpressions * 100).toFixed(2)
        : '0',
      bestDay: bestDayResult.rows[0]
        ? { date: bestDayResult.rows[0].date, impressions: Number(bestDayResult.rows[0].impressions) }
        : null,
    };
  }

  /**
   * Get analytics data formatted for charts (engagement over time).
   */
  static async getChartData(
    userId: number,
    days: number = 30
  ): Promise<Array<{
    date: string;
    followers: number;
    impressions: number;
    profileVisits: number;
    mentions: number;
  }>> {
    const result = await pool.query(
      `SELECT date, followers, impressions, profile_visits, mentions
       FROM analytics
       WHERE user_id = $1
         AND date >= CURRENT_DATE - ($2 || ' days')::interval
       ORDER BY date ASC`,
      [userId, days]
    );

    return result.rows.map((row: any) => ({
      date: row.date,
      followers: Number(row.followers),
      impressions: Number(row.impressions),
      profileVisits: Number(row.profile_visits),
      mentions: Number(row.mentions),
    }));
  }

  /**
   * Delete analytics data older than a specified number of days.
   */
  static async cleanupOldRecords(daysToKeep: number = 365): Promise<number> {
    const result = await pool.query(
      'DELETE FROM analytics WHERE date < CURRENT_DATE - ($1 || \' days\')::interval',
      [daysToKeep]
    );
    return result.rowCount || 0;
  }
}
