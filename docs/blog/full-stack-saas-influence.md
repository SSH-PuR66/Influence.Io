---
title: "Building a Full-Stack Creator SaaS: GPT-4 Threads, Stripe Billing, and RBAC — The Whole Stack"
published: false
description: "Influence.io is a creator command center with AI content generation, analytics, scheduling, and subscription management. Here's the full architecture."
tags: typescript, react, saas, stripe
cover_image: ""
canonical_url:
---

I wanted to build a SaaS product that wasn't a toy. Not a landing page with a waitlist. Not a CRUD app pretending to be a product. Something with real billing, real AI integration, real role-based access, and a real deployment story.

**Influence.io** is what came out of that: a creator command center for Twitter/X. Generate threads with GPT-4, track analytics, schedule posts, manage subscribers, and handle payments with Stripe. Full stack, fully typed, fully containerized.

---

## What it does

| Feature | How it works |
|---|---|
| **AI Thread Generator** | GPT-4 with 6 tone presets (professional, casual, provocative, educational, storytelling, analytical) |
| **Content Improvement** | AI-powered rewriting + sentiment analysis |
| **Analytics Dashboard** | Impressions, engagement rates, growth charts via Recharts |
| **Content Calendar** | Schedule posts for optimal times, node-cron execution |
| **Subscriptions** | Stripe Checkout → webhook → automatic tier upgrade |
| **Admin Dashboard** | User management, revenue tracking, audit logs |
| **Notifications** | Real-time activity feed for post engagement and billing |
| **Email Workflows** | Verification, password reset, subscription confirmations via Nodemailer |

---

## Tech stack

```
Client (React 18 + TypeScript + Tailwind)
  ↕ Axios
Server (Express 4 + TypeScript)
  ↕ pg (PostgreSQL pool)
Database (PostgreSQL 15)
  + Redis 7 (caching/sessions)
  + Stripe (billing)
  + OpenAI (GPT-4)
  + Nodemailer (email)
```

Everything runs in Docker Compose — four containers (client via Nginx, server, Postgres, Redis) + external API integrations.

---

## The AI service

The thread generator is the flagship feature. Here's the flow:

1. User pastes their content idea or rough draft
2. Selects a tone preset
3. Backend builds a GPT-4 prompt with the tone instructions
4. Response is parsed into individual tweets (thread format)
5. User can edit, reorder, and schedule

The tone presets aren't just adjectives. Each one has a detailed system prompt that tells GPT-4 *how* to write, not just what mood to use. "Provocative" gets instructions about bold claims and contrarian takes. "Educational" gets instructions about structure and clarity.

```typescript
const toneInstructions = {
  provocative: 'Make bold, contrarian claims. Challenge conventional wisdom...',
  educational: 'Use clear structure. Start with the big picture, then break it down...',
  // ... 4 more
}
```

---

## Role-based access

Three tiers, enforced at the middleware level:

| Tier | Price | Features |
|---|---|---|
| Free | $0 | 5 AI generations/day, basic analytics |
| Pro | $29/mo | Unlimited AI, full analytics, scheduling, export |
| Enterprise | $99/mo | Everything + admin dashboard, audit logs, priority support |

The middleware chain:

```typescript
router.post('/generate',
  authMiddleware,           // JWT verification
  subscriptionGuard('pro'), // Requires Pro or higher
  rateLimiter.ai,           // AI-specific rate limiting
  postController.generate
)
```

Three separate rate limiters: general (100 req/15min), auth (5 login attempts/15min), and AI (20 generations/hour for Pro, 50 for Enterprise).

---

## Stripe integration

Not just a "buy" button. The full billing lifecycle:

1. **Checkout** — `stripe.checkout.Session.create()` with the appropriate price ID
2. **Webhook** — validates the `checkout.session.completed` event, upgrades the user's tier in Postgres
3. **Customer Portal** — users can manage their subscription (cancel, update card) via Stripe's hosted portal
4. **Downgrade handling** — when a subscription ends, the webhook downgrades the tier

```typescript
// Webhook handler (simplified)
if (event.type === 'checkout.session.completed') {
  const session = event.data.object
  await User.updateTier(session.client_reference_id, 'pro')
  await sendEmail(user.email, 'subscription-confirmed', { plan: 'Pro' })
}
```

---

## Email system

Five email templates, all through Nodemailer with SendGrid compatibility:

1. **Email verification** — signup confirmation with verification link
2. **Password reset** — time-limited token link
3. **Subscription confirmed** — welcome to Pro/Enterprise
4. **Subscription cancelled** — downgrade notice with feedback request
5. **Weekly digest** — engagement summary

---

## Testing

The backend has a full Jest test suite covering:

- JWT auth middleware (valid/invalid/expired tokens)
- Error handling middleware (AppError propagation, unknown errors)
- AI service (GPT-4 call format, response parsing, error handling)
- Stripe service (checkout creation, webhook validation)
- Utility helpers (sanitization, formatting, slugification)

---

## What this project demonstrates

For anyone evaluating this:

- **TypeScript end-to-end** — client and server, fully typed
- **Production billing** — not mock Stripe, real checkout + webhooks + portal
- **AI integration** — not a ChatGPT wrapper, a structured content generation system with presets
- **Security** — JWT, bcrypt, rate limiting, input validation, RBAC
- **DevOps** — Docker Compose, Nginx reverse proxy, multi-container architecture
- **Database design** — PostgreSQL with proper migrations, pool management, graceful shutdown

---

## Lessons learned

1. **Stripe webhooks are the hardest part of billing.** The checkout is easy. Handling every edge case in the webhook (duplicate events, failed payments, subscription updates) is where the complexity lives.
2. **Rate limiting needs to be per-feature, not global.** A blanket rate limit doesn't make sense when AI calls cost money and login attempts are a security concern. Three separate limiters solved this.
3. **TypeScript pays for itself.** The upfront cost of typing everything is real, but catching bugs at compile time instead of in production is worth it every time.

---

*Source: [github.com/SSH-PuR66/Influence.Io](https://github.com/SSH-PuR66/Influence.Io)*
