/**
 * Audit Logger Middleware
 * Automatically logs all authenticated requests to the audit_logs table.
 * This middleware should be placed after the authenticate middleware.
 */

import { Request, Response, NextFunction } from 'express';
import { createAuditLog } from '../services/auditService';

// Map HTTP methods and routes to human-readable action names
const ACTION_MAP: Record<string, string> = {
  'POST /api/auth/register': 'user.registered',
  'POST /api/auth/login': 'user.logged_in',
  'GET /api/auth/me': 'user.profile_viewed',
  'PATCH /api/auth/profile': 'user.profile_updated',
  'PATCH /api/auth/password': 'user.password_changed',
  'POST /api/auth/forgot-password': 'user.password_reset_requested',
  'POST /api/auth/reset-password': 'user.password_reset_completed',
  'POST /api/auth/verify-email': 'user.email_verified',
  'DELETE /api/auth/account': 'user.account_deleted',
  'POST /api/posts': 'post.created',
  'GET /api/posts': 'post.list_viewed',
  'GET /api/posts/stats': 'post.stats_viewed',
  'PATCH /api/posts': 'post.updated',
  'DELETE /api/posts': 'post.deleted',
  'POST /api/ai/generate': 'ai.thread_generated',
  'POST /api/ai/hooks': 'ai.hooks_generated',
  'POST /api/ai/improve': 'ai.content_improved',
  'POST /api/ai/analyze': 'ai.sentiment_analyzed',
  'POST /api/subscriptions/create': 'subscription.checkout_created',
  'GET /api/subscriptions': 'subscription.viewed',
  'POST /api/subscriptions/portal': 'subscription.portal_opened',
  'POST /api/subscriptions/cancel': 'subscription.canceled',
  'GET /api/subscriptions/history': 'subscription.history_viewed',
  'GET /api/analytics/dashboard': 'analytics.dashboard_viewed',
  'GET /api/analytics/engagement': 'analytics.engagement_viewed',
  'GET /api/analytics/export': 'analytics.data_exported',
  'GET /api/admin/stats': 'admin.stats_viewed',
  'GET /api/admin/users': 'admin.users_viewed',
  'PATCH /api/admin/users': 'admin.user_updated',
  'GET /api/admin/audit-logs': 'admin.audit_viewed',
};

// Routes that should NOT be logged (high frequency, low value)
const SKIP_ROUTES = [
  '/api/notifications',
  '/health',
  '/webhook',
];

// Resource types extracted from route patterns
const RESOURCE_TYPE_MAP: Record<string, string> = {
  '/api/auth': 'user',
  '/api/posts': 'post',
  '/api/ai': 'ai_generation',
  '/api/subscriptions': 'subscription',
  '/api/notifications': 'notification',
  '/api/analytics': 'analytics',
  '/api/admin': 'admin',
};

function resolveAction(req: Request): string {
  const key = `${req.method} ${req.route?.path || req.originalUrl.split('?')[0]}`;
  return ACTION_MAP[key] || `${req.method.toLowerCase()}.${req.route?.path || 'unknown'}`;
}

function resolveResourceType(req: Request): string {
  const url = req.originalUrl;
  for (const [prefix, type] of Object.entries(RESOURCE_TYPE_MAP)) {
    if (url.startsWith(prefix)) return type;
  }
  return 'unknown';
}

function resolveResourceId(req: Request): number | undefined {
  const urlParts = req.originalUrl.split('/');
  // Look for numeric ID in URL path (e.g., /api/posts/123)
  for (const part of urlParts) {
    if (/^\d+$/.test(part)) return parseInt(part);
  }
  return undefined;
}

function shouldSkip(req: Request): boolean {
  return SKIP_ROUTES.some((route) => req.originalUrl.startsWith(route));
}

export const auditLogger = (req: Request, res: Response, next: NextFunction) => {
  // Skip logging for non-authenticated routes and high-frequency endpoints
  if (shouldSkip(req)) {
    return next();
  }

  // Capture the original end function
  const originalEnd = res.end;

  // Override res.end to capture the response
  res.end = function (...args: any[]) {
    res.end = originalEnd;
    res.end.apply(res, args);

    // Only log successful requests (2xx) for authenticated users
    const userId = (req as any).user?.id;
    if (userId && res.statusCode >= 200 && res.statusCode < 300) {
      const details: any = {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
      };

      // For POST/PATCH/DELETE, include a sanitized version of the body
      if (['POST', 'PATCH', 'PUT'].includes(req.method) && req.body) {
        const sanitized = { ...req.body };
        // Never log passwords or tokens
        delete sanitized.password;
        delete sanitized.current_password;
        delete sanitized.new_password;
        delete sanitized.confirm_password;
        delete sanitized.token;
        details.body = sanitized;
      }

      // Log asynchronously (fire and forget)
      createAuditLog({
        userId,
        action: resolveAction(req),
        resourceType: resolveResourceType(req),
        resourceId: resolveResourceId(req),
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
        details,
      }).catch(() => {
        // Audit logging should never break the request cycle
      });
    }
  };

  next();
};

/**
 * Express middleware factory that creates a custom audit logger for specific routes.
 * Useful when you want to add custom details to the audit log.
 */
export const createAuditEntry = (action: string, resourceType?: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const originalEnd = res.end;

    res.end = function (...args: any[]) {
      res.end = originalEnd;
      res.end.apply(res, args);

      const userId = (req as any).user?.id;
      if (userId && res.statusCode >= 200 && res.statusCode < 300) {
        createAuditLog({
          userId,
          action,
          resourceType,
          resourceId: resolveResourceId(req),
          ipAddress: req.ip || req.socket.remoteAddress,
          userAgent: req.headers['user-agent'],
          details: {
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            query: req.query,
          },
        }).catch(() => {});
      }
    };

    next();
  };
};

/**
 * Rate limit audit logger - logs when a rate limit is hit.
 */
export const rateLimitAuditLogger = (req: Request, res: Response, next: NextFunction) => {
  const originalEnd = res.end;

  res.end = function (...args: any[]) {
    res.end = originalEnd;
    res.end.apply(res, args);

    if (res.statusCode === 429) {
      const userId = (req as any).user?.id;
      createAuditLog({
        userId,
        action: 'security.rate_limit_hit',
        resourceType: 'security',
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
        details: {
          path: req.originalUrl,
          method: req.method,
        },
      }).catch(() => {});
    }
  };

  next();
};
