import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error';
import { sendVerificationEmail, sendPasswordResetEmail } from '../services/emailService';

const generateToken = (payload: any) => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const register = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { email, password, username, full_name } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    if (password.length < 8) {
      throw new AppError('Password must be at least 8 characters', 400);
    }

    if (username && (username.length < 3 || username.length > 30)) {
      throw new AppError('Username must be between 3 and 30 characters', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const verificationToken = uuidv4();

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, username, full_name, email_verification_token)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, username, full_name, subscription_tier, email_verified`,
      [email, hashedPassword, username || null, full_name || null, verificationToken]
    );

    const user = result.rows[0];
    const token = generateToken({
      id: user.id,
      email: user.email,
      tier: user.subscription_tier,
    });

    await sendVerificationEmail(email, verificationToken).catch(() => {
      console.error('Failed to send verification email');
    });

    res.status(201).json({ user, token });
  } catch (err: any) {
    if (err.code === '23505') {
      const field = err.detail.includes('email') ? 'Email' : 'Username';
      return next(new AppError(`${field} already exists`, 409));
    }
    next(err);
  }
};

export const login = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND is_active = true',
      [email]
    );

    if (result.rows.length === 0) {
      throw new AppError('Invalid credentials', 401);
    }

    const user = result.rows[0];
    const validPass = await bcrypt.compare(password, user.password_hash);

    if (!validPass) {
      throw new AppError('Invalid credentials', 401);
    }

    await pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

    const token = generateToken({
      id: user.id,
      email: user.email,
      tier: user.subscription_tier,
    });

    const { password_hash, email_verification_token, password_reset_token, ...safeUser } = user;

    res.json({ user: safeUser, token });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(
      `SELECT id, email, username, full_name, bio, avatar_url, twitter_handle,
              subscription_tier, subscription_status, ai_credits_used, ai_credits_limit,
              email_verified, role, last_login, created_at
       FROM users WHERE id = $1`,
      [req.user!.id]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { username, full_name, bio, avatar_url, twitter_handle } = req.body;
    const userId = req.user!.id;

    const result = await pool.query(
      `UPDATE users
       SET username = COALESCE($1, username),
           full_name = COALESCE($2, full_name),
           bio = COALESCE($3, bio),
           avatar_url = COALESCE($4, avatar_url),
           twitter_handle = COALESCE($5, twitter_handle),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING id, email, username, full_name, bio, avatar_url, twitter_handle`,
      [username, full_name, bio, avatar_url, twitter_handle, userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    res.json({ user: result.rows[0] });
  } catch (err: any) {
    if (err.code === '23505') {
      return next(new AppError('Username already taken', 409));
    }
    next(err);
  }
};

export const changePassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { current_password, new_password } = req.body;
    const userId = req.user!.id;

    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const validPass = await bcrypt.compare(current_password, result.rows[0].password_hash);
    if (!validPass) {
      throw new AppError('Current password is incorrect', 401);
    }

    if (new_password.length < 8) {
      throw new AppError('New password must be at least 8 characters', 400);
    }

    const hashedPassword = await bcrypt.hash(new_password, 12);
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, userId]
    );

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.json({ message: 'If the email exists, a reset link has been sent' });
    }

    const resetToken = uuidv4();
    const resetExpires = new Date(Date.now() + 3600000);

    await pool.query(
      'UPDATE users SET password_reset_token = $1, password_reset_expires = $2 WHERE id = $3',
      [resetToken, resetExpires, result.rows[0].id]
    );

    await sendPasswordResetEmail(email, resetToken).catch(() => {
      console.error('Failed to send password reset email');
    });

    res.json({ message: 'If the email exists, a reset link has been sent' });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { token, new_password } = req.body;

    const result = await pool.query(
      'SELECT * FROM users WHERE password_reset_token = $1 AND password_reset_expires > CURRENT_TIMESTAMP',
      [token]
    );

    if (result.rows.length === 0) {
      throw new AppError('Invalid or expired reset token', 400);
    }

    const hashedPassword = await bcrypt.hash(new_password, 12);
    await pool.query(
      `UPDATE users
       SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [hashedPassword, result.rows[0].id]
    );

    res.json({ message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
};

export const verifyEmail = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { token } = req.body;

    const result = await pool.query(
      'UPDATE users SET email_verified = true, email_verification_token = NULL WHERE email_verification_token = $1 RETURNING id',
      [token]
    );

    if (result.rows.length === 0) {
      throw new AppError('Invalid verification token', 400);
    }

    res.json({ message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
};

export const deleteAccount = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await pool.query('UPDATE users SET is_active = false WHERE id = $1', [req.user!.id]);
    res.json({ message: 'Account deactivated successfully' });
  } catch (err) {
    next(err);
  }
};
