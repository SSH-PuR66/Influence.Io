import { authenticate, requireSubscription, requireRole } from '../../src/middleware/auth';
import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Mock the database
jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
}));

describe('Auth Middleware', () => {
  let mockReq: any;
  let mockRes: any;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      header: jest.fn(),
      user: undefined,
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
  });

  describe('authenticate', () => {
    it('should return 401 if no token is provided', async () => {
      mockReq.header.mockReturnValue(undefined);
      await authenticate(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Access denied. No token provided.' });
    });

    it('should return 400 if token is invalid', async () => {
      mockReq.header.mockReturnValue('Bearer invalid-token');
      await authenticate(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid token.' });
    });

    it('should call next with valid token and active user', async () => {
      const pool = require('../../src/config/database').default;
      pool.query.mockResolvedValue({
        rows: [{
          id: 1,
          email: 'test@test.com',
          subscription_tier: 'pro',
          role: 'user',
          username: 'testuser',
        }],
      });

      const token = jwt.sign(
        { id: 1, email: 'test@test.com', tier: 'pro' },
        'test-secret-key',
        { expiresIn: '1h' }
      );
      mockReq.header.mockReturnValue(`Bearer ${token}`);

      await authenticate(mockReq, mockRes as Response, mockNext);
      expect(mockNext).toHaveBeenCalled();
      expect(mockReq.user).toBeDefined();
      expect(mockReq.user.id).toBe(1);
    });

    it('should return 401 if user is not found in database', async () => {
      const pool = require('../../src/config/database').default;
      pool.query.mockResolvedValue({ rows: [] });

      const token = jwt.sign(
        { id: 999, email: 'gone@test.com', tier: 'free' },
        'test-secret-key',
        { expiresIn: '1h' }
      );
      mockReq.header.mockReturnValue(`Bearer ${token}`);

      await authenticate(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(401);
    });
  });

  describe('requireSubscription', () => {
    it('should allow pro user accessing pro features', () => {
      mockReq.user = { id: 1, email: 'test@test.com', tier: 'pro', role: 'user', username: 'test' };
      const middleware = requireSubscription('pro');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should block free user accessing pro features', () => {
      mockReq.user = { id: 1, email: 'test@test.com', tier: 'free', role: 'user', username: 'test' };
      const middleware = requireSubscription('pro');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Upgrade to pro required',
        currentTier: 'free',
        requiredTier: 'pro',
      });
    });

    it('should block pro user accessing enterprise features', () => {
      mockReq.user = { id: 1, email: 'test@test.com', tier: 'pro', role: 'user', username: 'test' };
      const middleware = requireSubscription('enterprise');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(403);
    });

    it('should allow enterprise user accessing pro features', () => {
      mockReq.user = { id: 1, email: 'test@test.com', tier: 'enterprise', role: 'user', username: 'test' };
      const middleware = requireSubscription('pro');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should return 401 if no user on request', () => {
      const middleware = requireSubscription('pro');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(401);
    });
  });

  describe('requireRole', () => {
    it('should allow admin accessing admin routes', () => {
      mockReq.user = { id: 1, email: 'admin@test.com', tier: 'enterprise', role: 'admin', username: 'admin' };
      const middleware = requireRole('admin');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should block regular user accessing admin routes', () => {
      mockReq.user = { id: 1, email: 'test@test.com', tier: 'pro', role: 'user', username: 'test' };
      const middleware = requireRole('admin');
      middleware(mockReq, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(403);
    });
  });
});