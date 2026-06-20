import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createCheckoutSession, createPortalSession, getSubscriptionDetails, cancelSubscription, getPlans } from '../services/stripeService';
import pool from '../config/database';
import { AppError } from '../middleware/error';

export const getPlansHandler = async (req: AuthRequest, res: Response) => {
  res.json({ plans: getPlans() });
};

export const createSubscription = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { planKey } = req.body;
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    if (!planKey || !['pro', 'enterprise'].includes(planKey)) {
      throw new AppError('Invalid plan. Choose "pro" or "enterprise".', 400);
    }

    const session = await createCheckoutSession(req.user.id, planKey);
    res.json({ url: session.url, sessionId: session.id });
  } catch (err: any) {
    next(err);
  }
};

export const getSubscription = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const details = await getSubscriptionDetails(req.user.id);
    res.json(details);
  } catch (err) {
    next(err);
  }
};

export const createPortal = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const result = await pool.query('SELECT stripe_customer_id FROM users WHERE id = $1', [req.user.id]);
    if (!result.rows[0]?.stripe_customer_id) {
      throw new AppError('No billing account found', 404);
    }

    const session = await createPortalSession(result.rows[0].stripe_customer_id);
    res.json({ url: session.url });
  } catch (err) {
    next(err);
  }
};

export const cancelSub = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const result = await cancelSubscription(req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const getBillingHistory = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const result = await pool.query(
      `SELECT * FROM subscriptions
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ history: result.rows });
  } catch (err) {
    next(err);
  }
};
