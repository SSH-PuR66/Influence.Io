import { getPlans, createCheckoutSession, handleWebhook, cancelSubscription } from '../../src/services/stripeService';

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
}));

jest.mock('stripe', () => {
  return {
    __esModule: true,
    default: class MockStripe {
      customers = {
        create: jest.fn().mockResolvedValue({ id: 'cus_test123' }),
      };
      checkout = {
        sessions = {
          create: jest.fn().mockResolvedValue({
            id: 'cs_test',
            url: 'https://checkout.stripe.com/test',
          });
        }
      };
      subscriptions = {
        list: jest.fn().mockResolvedValue({
          data: [{ id: 'sub_test', current_period_end: Date.now() / 1000 + 86400 }],
        }),
        update: jest.fn().mockResolvedValue({}),
      };
      billingPortal = {
        sessions = {
          create: jest.fn().mockResolvedValue({ url: 'https://billing.stripe.com/test' }),
        }
      };
    },
  };
});

describe('Stripe Service', () => {
  describe('getPlans', () => {
    it('should return pro and enterprise plans', () => {
      const plans = getPlans();
      expect(plans).toHaveProperty('pro');
      expect(plans).toHaveProperty('enterprise');
      expect(plans.pro).toHaveProperty('priceId');
      expect(plans.pro).toHaveProperty('amount');
      expect(plans.enterprise.amount).toBeGreaterThan(plans.pro.amount);
    });
  });

  describe('createCheckoutSession', () => {
    it('should throw for invalid plan', async () => {
      await expect(createCheckoutSession(1, 'invalid_plan')).rejects.toThrow('Invalid plan');
    });

    it('should create a checkout session for pro plan', async () => {
      const pool = require('../../src/config/database').default;
      pool.query
        .mockResolvedValueOnce({ rows: [{ email: 'test@test.com', stripe_customer_id: 'cus_existing' }] });

      const session = await createCheckoutSession(1, 'pro');
      expect(session).toHaveProperty('url');
      expect(session).toHaveProperty('id');
    });

    it('should create a new Stripe customer if none exists', async () => {
      const pool = require('../../src/config/database').default;
      pool.query
        .mockResolvedValueOnce({ rows: [{ email: 'new@test.com', stripe_customer_id: null }] })
        .mockResolvedValueOnce({}); // update user

      const session = await createCheckoutSession(1, 'pro');
      expect(session).toHaveProperty('url');
      expect(pool.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('handleWebhook', () => {
    it('should handle checkout.session.completed', async () => {
      const pool = require('../../src/config/database').default;
      pool.query.mockResolvedValue({});

      const event = {
        type: 'checkout.session.completed',
        data: {
          object: {
            metadata: { userId: '1', planKey: 'pro' },
          },
        },
      } as any;

      await handleWebhook(event);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining(['pro', 'active', '1'])
      );
    });

    it('should handle customer.subscription.deleted', async () => {
      const pool = require('../../src/config/database').default;
      pool.query.mockResolvedValue({});

      const event = {
        type: 'customer.subscription.deleted',
        data: {
          object: {
            customer: 'cus_test',
          },
        },
      } as any;

      await handleWebhook(event);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining(['free', 'cus_test'])
      );
    });

    it('should log unhandled event types', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const event = { type: 'payment_intent.succeeded', data: {} } as any;

      await handleWebhook(event);
      expect(consoleSpy).toHaveBeenCalledWith('Unhandled Stripe event type: payment_intent.succeeded');

      consoleSpy.mockRestore();
    });
  });

  describe('cancelSubscription', () => {
    it('should throw if no Stripe customer found', async () => {
      const pool = require('../../src/config/database').default;
      pool.query.mockResolvedValue({ rows: [{ stripe_customer_id: null }] });

      await expect(cancelSubscription(1)).rejects.toThrow('No Stripe customer found');
    });
  });
});