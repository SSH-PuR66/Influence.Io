import pool from '../config/database';

export interface INotification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  data: any;
  created_at: Date;
}

export interface CreateNotificationDTO {
  user_id: number;
  type: string;
  title: string;
  message: string;
  data?: any;
}

export class NotificationModel {
  /**
   * Create a new notification for a user.
   */
  static async create(data: CreateNotificationDTO): Promise<INotification> {
    const result = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.user_id, data.type, data.title, data.message, data.data ? JSON.stringify(data.data) : null]
    );
    return result.rows[0];
  }

  /**
   * Get all notifications for a user with optional filtering.
   */
  static async findByUserId(userId: number, options?: {
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ notifications: INotification[]; total: number; unreadCount: number }> {
    let whereClause = 'WHERE user_id = $1';
    const params: any[] = [userId];

    if (options?.unreadOnly) {
      whereClause += ' AND is_read = false';
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM notifications ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const unreadResult = await pool.query(
      'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false',
      [userId]
    );
    const unreadCount = parseInt(unreadResult.rows[0].count);

    const limit = options?.limit || 20;
    const offset = options?.offset || 0;

    const result = await pool.query(
      `SELECT * FROM notifications ${whereClause} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return {
      notifications: result.rows,
      total,
      unreadCount,
    };
  }

  /**
   * Mark a single notification as read.
   */
  static async markAsRead(notificationId: number, userId: number): Promise<boolean> {
    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [notificationId, userId]
    );
    return result.rowCount > 0;
  }

  /**
   * Mark all notifications as read for a user.
   */
  static async markAllAsRead(userId: number): Promise<number> {
    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false',
      [userId]
    );
    return result.rowCount || 0;
  }

  /**
   * Delete a notification.
   */
  static async delete(notificationId: number, userId: number): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
      [notificationId, userId]
    );
    return result.rowCount > 0;
  }

  /**
   * Delete all read notifications older than a specified number of days.
   */
  static async cleanupReadNotifications(daysOld: number = 30): Promise<number> {
    const result = await pool.query(
      'DELETE FROM notifications WHERE is_read = true AND created_at < CURRENT_DATE - ($1 || \' days\')::interval',
      [daysOld]
    );
    return result.rowCount || 0;
  }

  /**
   * Get notification counts by type for a user.
   */
  static async getCountsByType(userId: number): Promise<Array<{ type: string; count: number }>> {
    const result = await pool.query(
      `SELECT type, COUNT(*) as count
       FROM notifications
       WHERE user_id = $1 AND is_read = false
       GROUP BY type
       ORDER BY count DESC`,
      [userId]
    );
    return result.rows;
  }

  /**
   * Create a batch of notifications for multiple users.
   */
  static async createBatch(notifications: CreateNotificationDTO[]): Promise<void> {
    if (notifications.length === 0) return;

    const values = notifications.map((n, i) => {
      const offset = i * 5;
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`;
    });

    const params = notifications.flatMap((n) => [
      n.user_id,
      n.type,
      n.title,
      n.message,
      n.data ? JSON.stringify(n.data) : null,
    ]);

    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, data) VALUES ${values.join(', ')}`,
      params
    );
  }
}
