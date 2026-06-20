import Stripe from 'stripe';
import pool from '../config/database';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2023-10-16',
});

const PLANS = {
  pro: {
    priceId: process.env.STRIPE_PRO_PRICE_ID || 'price_pro_monthly',
    name: 'Pro Creator',
    amount: 2900,
  },
  enterprise: {
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_enterprise_monthly',
    name: 'Enterprise',
    amount: 9900,
  },
};

export const getPlans = () => PLANS;

export const createCheckoutSession = async (userId: number, planKey: string) => {
  const plan = PLANS[planKey as keyof typeof PLANS];
  if (!plan) {
    throw new Error(`Invalid plan: ${planKey}`);
  }

  const userRes = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
  if (userRes.rows.length === 0) {
    throw new Error('User not found');
  }

  let customerId = userRes.rows[0].stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: userRes.rows[0].email,
      metadata: { userId: userId.toString() },
    });
    customerId = customer.id;

    await pool.query('UPDATE users SET stripe_customer_id = $1 WHERE id = $2', [customerId, userId]);
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: plan.priceId,
        quantity: 1,
      },
    ],
    success_url: `${process.env.CLIENT_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL}/pricing?canceled=true`,
    metadata: { userId: userId.toString(), planKey },
  });

  return session;
};

export const createPortalSession = async (customerId: string) => {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.CLIENT_URL}/dashboard`,
  });

  return session;
};

export const handleWebhook = async (event: Stripe.Event) => {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const planKey = session.metadata?.planKey;

      if (userId && planKey) {
        await pool.query(
          'UPDATE users SET subscription_tier = $1, subscription_status = $2 WHERE id = $3',
          [planKey, 'active', userId]
        );
      }
      break;
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      const status = subscription.status;

      if (status === 'active') {
        const priceId = subscription.items.data[0]?.price?.id;
        let tier = 'pro';
        if (priceId === PLANS.enterprise.priceId) tier = 'enterprise';
        else if (priceId === PLANS.pro.priceId) tier = 'pro';

        await pool.query(
          `UPDATE users SET subscription_tier = $1, subscription_status = 'active', current_period_end = $2
           WHERE stripe_customer_id = $3`,
          [tier, new Date(subscription.current_period_end * 1000), customerId]
        );
      }
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;

      await pool.query(
        `UPDATE users SET subscription_tier = 'free', subscription_status = 'canceled', current_period_end = NULL
         WHERE stripe_customer_id = $1`,
        [customerId]
      );
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;

      const userRes = await pool.query(
        'SELECT id FROM users WHERE stripe_customer_id = $1',
        [customerId]
      );
      if (userRes.rows.length > 0) {
        await pool.query(
          `INSERT INTO notifications (user_id, type, title, message)
           VALUES ($1, 'billing', 'Payment Failed', 'Your subscription payment failed. Please update your payment method.')`,
          [userRes.rows[0].id]
        );
      }
      break;
    }

    default:
      console.log(`Unhandled Stripe event type: ${event.type}`);
  }
};

export const getSubscriptionDetails = async (userId: number) => {
  const result = await pool.query(
    `SELECT u.subscription_tier, u.subscription_status, u.current_period_end,
            s.stripe_subscription_id, s.status, s.current_period_start, s.current_period_end as sub_end,
            s.amount, s.currency
     FROM users u
     LEFT JOIN subscriptions s ON u.id = s.user_id
     WHERE u.id = $1`,
    [userId]
  );

  return result.rows[0] || null;
};

export const cancelSubscription = async (userId: number) => {
  const userRes = await pool.query(
    'SELECT stripe_customer_id, subscription_tier FROM users WHERE id = $1',
    [userId]
  );

  if (!userRes.rows[0]?.stripe_customer_id) {
    throw new Error('No Stripe customer found');
  }

  const subscriptions = await stripe.subscriptions.list({
    customer: userRes.rows[0].stripe_customer_id,
    status: 'active',
  });

  if (subscriptions.data.length > 0) {
    await stripe.subscriptions.update(subscriptions.data[0].id, {
      cancel_at_period_end: true,
    });
  }

  return { message: 'Subscription will be canceled at the end of the billing period' };
};
