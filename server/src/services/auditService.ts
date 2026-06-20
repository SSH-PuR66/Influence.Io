/**
 * Audit Logging Service
 * Provides a structured way to log user actions for compliance and debugging.
 */

import pool from '../config/database';
import { Request } from 'express';

interface AuditLogEntry {
  userId?: number;
  action: string;
  resourceType?: string;
  resourceId?: number;
  ipAddress?: string;
  userAgent?: string;
  details?: any;
}

export const createAuditLog = async (entry: AuditLogEntry): Promise<void> => {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        entry.userId || null,
        entry.action,
        entry.resourceType || null,
        entry.resourceId || null,
        entry.ipAddress || null,
        entry.userAgent || null,
        entry.details ? JSON.stringify(entry.details) : null,
      ]
    );
  } catch (error) {
    // Audit logging should not break the request
    console.error('Failed to create audit log:', error);
  }
};

export const logFromRequest = (req: Request, action: string, resourceType?: string, resourceId?: number, details?: any): void => {
  const userId = (req as any).user?.id;
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';

  // Fire and forget - don't await
  createAuditLog({
    userId,
    action,
    resourceType,
    resourceId,
    ipAddress,
    userAgent,
    details,
  });
};

export const getAuditLogs = async (filters: {
  userId?: number;
  action?: string;
  resourceType?: string;
  limit?: number;
  offset?: number;
}): Promise<any[]> => {
  let query = 'SELECT * FROM audit_logs WHERE 1=1';
  const params: any[] = [];
  let paramIndex = 1;

  if (filters.userId) {
    query += ` AND user_id = $${paramIndex++}`;
    params.push(filters.userId);
  }

  if (filters.action) {
    query += ` AND action = $${paramIndex++}`;
    params.push(filters.action);
  }

  if (filters.resourceType) {
    query += ` AND resource_type = $${paramIndex++}`;
    params.push(filters.resourceType);
  }

  query += ` ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`;
  params.push(filters.limit || 50, filters.offset || 0);

  const result = await pool.query(query, params);
  return result.rows;
};

export const getUserActivitySummary = async (userId: number): Promise<any> => {
  const result = await pool.query(
    `SELECT
       COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as actions_today,
       COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as actions_this_week,
       COUNT(*) as total_actions,
       COUNT(DISTINCT action) as unique_actions,
       MAX(created_at) as last_activity
     FROM audit_logs
     WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0];
};

// Predefined action constants for consistent logging
export const AuditActions = {
  // Auth actions
  USER_REGISTERED: 'user.registered',
  USER_LOGGED_IN: 'user.logged_in',
  USER_LOGGED_OUT: 'user.logged_out',
  USER_PASSWORD_CHANGED: 'user.password_changed',
  USER_PASSWORD_RESET: 'user.password_reset',
  USER_EMAIL_VERIFIED: 'user.email_verified',
  USER_PROFILE_UPDATED: 'user.profile_updated',
  USER_ACCOUNT_DELETED: 'user.account_deleted',

  // Post actions
  POST_CREATED: 'post.created',
  POST_UPDATED: 'post.updated',
  POST_DELETED: 'post.deleted',
  POST_PUBLISHED: 'post.published',
  POST_SCHEDULED: 'post.scheduled',

  // AI actions
  AI_THREAD_GENERATED: 'ai.thread_generated',
  AI_HOOKS_GENERATED: 'ai.hooks_generated',
  AI_CONTENT_IMPROVED: 'ai.content_improved',
  AI_SENTIMENT_ANALYZED: 'ai.sentiment_analyzed',

  // Subscription actions
  SUBSCRIPTION_CREATED: 'subscription.created',
  SUBSCRIPTION_UPDATED: 'subscription.updated',
  SUBSCRIPTION_CANCELED: 'subscription.canceled',
  SUBSCRIPTION_PORTAL: 'subscription.portal_opened',

  // Admin actions
  ADMIN_USER_ROLE_CHANGED: 'admin.user_role_changed',
  ADMIN_USER_TOGGLED: 'admin.user_toggled',
  ADMIN_AUDIT_VIEWED: 'admin.audit_viewed',

  // Resource types
  RESOURCE_USER: 'user',
  RESOURCE_POST: 'post',
  RESOURCE_SUBSCRIPTION: 'subscription',
  RESOURCE_NOTIFICATION: 'notification',
} as const;
