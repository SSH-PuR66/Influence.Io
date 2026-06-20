import cron from 'node-cron';
import pool from '../config/database';
import { sendPostPublishedNotification } from './emailService';

const publishScheduledPosts = async () => {
  try {
    const result = await pool.query(
      `UPDATE posts
       SET status = 'published', published_at = CURRENT_TIMESTAMP
       WHERE status = 'scheduled' AND scheduled_at <= CURRENT_TIMESTAMP
       RETURNING posts.*, users.email
       FROM users
       WHERE posts.user_id = users.id`
    );

    for (const post of result.rows) {
      console.log(`Published scheduled post ${post.id} for user ${post.user_id}`);

      // Create notification
      await pool.query(
        `INSERT INTO notifications (user_id, type, title, message)
         VALUES ($1, 'post', 'Post Published', 'Your scheduled post has been published successfully.')`,
        [post.user_id]
      );

      // Send email notification
      if (post.email) {
        await sendPostPublishedNotification(post.email, post.title || 'Untitled Post').catch(() => {
          console.error(`Failed to send publish notification for post ${post.id}`);
        });
      }
    }

    if (result.rows.length > 0) {
      console.log(`Published ${result.rows.length} scheduled posts`);
    }
  } catch (error) {
    console.error('Error publishing scheduled posts:', error);
  }
};

const updateAnalyticsSnapshot = async () => {
  try {
    // This would typically call the Twitter API to fetch real analytics
    // For now, it creates placeholder entries
    console.log('Analytics snapshot job running...');
  } catch (error) {
    console.error('Error updating analytics:', error);
  }
};

const cleanupExpiredTokens = async () => {
  try {
    await pool.query(`
      UPDATE users
      SET password_reset_token = NULL, password_reset_expires = NULL
      WHERE password_reset_expires < CURRENT_TIMESTAMP
    `);
    console.log('Cleaned up expired password reset tokens');
  } catch (error) {
    console.error('Error cleaning up tokens:', error);
  }
};

export const initScheduler = () => {
  // Run every minute to check for scheduled posts
  cron.schedule('* * * * *', publishScheduledPosts);

  // Run daily at midnight to update analytics
  cron.schedule('0 0 * * *', updateAnalyticsSnapshot);

  // Run hourly to clean up expired tokens
  cron.schedule('0 * * * *', cleanupExpiredTokens);

  console.log('Scheduler initialized');
};
