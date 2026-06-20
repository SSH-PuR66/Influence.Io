import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/database';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    tier: string;
    role: string;
    username: string;
  };
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    
    // Verify user still exists and is active
    const result = await pool.query(
      'SELECT id, email, subscription_tier, role, username FROM users WHERE id = $1 AND is_active = true',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'User not found or deactivated.' });
    }

    req.user = {
      id: result.rows[0].id,
      email: result.rows[0].email,
      tier: result.rows[0].subscription_tier,
      role: result.rows[0].role,
      username: result.rows[0].username,
    };
    next();
  } catch (ex) {
    if (ex instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Token expired. Please log in again.' });
    }
    res.status(400).json({ error: 'Invalid token.' });
  }
};

export const requireSubscription = (tier: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const tiers = ['free', 'pro', 'enterprise'];
    const userLevel = tiers.indexOf(req.user.tier || 'free');
    const requiredLevel = tiers.indexOf(tier);

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        error: `Upgrade to ${tier} required`,
        currentTier: req.user.tier,
        requiredTier: tier,
      });
    }
    next();
  };
};

export const requireRole = (role: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    if (req.user.role !== role) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

export const optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    const result = await pool.query(
      'SELECT id, email, subscription_tier, role, username FROM users WHERE id = $1 AND is_active = true',
      [decoded.id]
    );
    if (result.rows.length > 0) {
      req.user = {
        id: result.rows[0].id,
        email: result.rows[0].email,
        tier: result.rows[0].subscription_tier,
        role: result.rows[0].role,
        username: result.rows[0].username,
      };
    }
  } catch (ex) {
    // Silently fail for optional auth
  }
  next();
};
