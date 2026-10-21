# Influence.io

**Created and maintained by [Sergio Rodriguez (SSH-PuR66)](https://github.com/SSH-PuR66).**

**Follow the creator workflow across the service boundary.** The React interface lives in [`client/`](client/); the Express/TypeScript API lives in [`server/`](server/). The useful review path is the [client manifest](client/package.json), [server manifest](server/package.json), and [service wiring](docker-compose.yml).

This is an application prototype with external billing, model, mail, and database dependencies. The source documents its integration paths; it does not establish customer adoption or business results.

> The Creator Command Center — AI-powered thread generation, social media analytics, and subscriber community management for content creators.

![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![Node](https://img.shields.io/badge/Node-20-green)
![React](https://img.shields.io/badge/React-18-cyan)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

## Overview

Influence.io is a full-stack SaaS application that helps content creators (especially on Twitter/X) grow their audience through AI-assisted content creation, scheduling, analytics, and paid community management.

### Key Features

- **AI Thread Generator** — Generate viral Twitter/X threads using GPT-4 with 6 tone presets
- **Content Improvement** — AI-powered content enhancement and sentiment analysis
- **Analytics Dashboard** — Track impressions, engagement rates, and growth over time with interactive charts
- **Content Calendar** — Schedule posts for optimal publishing times
- **Subscription Management** — Stripe-powered billing with Free, Pro ($29/mo), and Enterprise ($99/mo) plans
- **Admin Dashboard** — User management, revenue tracking, and audit logs
- **Notification System** — Real-time notifications for post activity and billing events
- **Email Workflows** — Verification emails, password resets, subscription confirmations
- **Role-Based Access** — Tiered feature access (Free → Pro → Enterprise)
- **Responsive Design** — Full mobile support with Tailwind CSS

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS 3, Recharts, Axios, Lucide Icons |
| Backend | Node.js, Express 4, TypeScript |
| Database | PostgreSQL 15 |
| Cache | Redis 7 |
| Payments | Stripe (Checkout, Webhooks, Customer Portal) |
| AI | OpenAI GPT-4 |
| Email | Nodemailer (SendGrid compatible) |
| Scheduling | node-cron |
| Infrastructure | Docker, Docker Compose, Nginx |

## Project Structure

```
influence-io/
├── docker-compose.yml          # Multi-service orchestration
├── .env.example                # Environment variable template
├── .gitignore
├── README.md
├── server/                     # Backend API
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.js
│   ├── .env.example
│   └── src/
│       ├── server.ts           # Entry point with graceful shutdown
│       ├── app.ts              # Express app with middleware stack
│       ├── config/
│       │   └── database.ts     # PostgreSQL pool + migrations
│       ├── models/
│       │   ├── User.ts         # User model with CRUD
│       │   ├── Post.ts         # Post model with pagination
│       │   └── Subscription.ts # Subscription model + revenue
│       ├── routes/
│       │   ├── api.ts          # All API routes with validation
│       │   ├── webhook.ts      # Stripe webhook endpoint
│       │   └── admin.ts        # Admin-only routes
│       ├── controllers/
│       │   ├── authController.ts      # Auth, profile, password
│       │   ├── postController.ts      # CRUD, AI generation, stats
│       │   ├── subController.ts       # Stripe checkout/portal
│       │   ├── analyticsController.ts # Dashboard, engagement, export
│       │   ├── notificationController.ts
│       │   └── adminController.ts     # User mgmt, stats, audit logs
│       ├── middleware/
│       │   ├── auth.ts         # JWT, subscription, role guards
│       │   ├── error.ts        # AppError + global handler
│       │   ├── logger.ts       # Request logging
│       │   ├── rateLimit.ts    # Rate limiters (general, auth, AI)
│       │   └── validate.ts     # express-validator formatter
│       ├── services/
│       │   ├── stripeService.ts    # Checkout, webhooks, billing
│       │   ├── aiService.ts        # GPT-4 thread generation
│       │   ├── emailService.ts     # 5 email templates
│       │   └── schedulerService.ts # Cron jobs
│       ├── utils/
│       │   └── helpers.ts      # Sanitize, format, slugify, etc.
│       └── __tests__/
│           ├── setup.ts
│           ├── middleware/auth.test.ts
│           ├── middleware/error.test.ts
│           ├── services/aiService.test.ts
│           ├── services/stripeService.test.ts
│           └── utils/helpers.test.ts
└── client/                     # Frontend React App
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── tsconfig.json
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── index.tsx           # Entry point
        ├── index.css           # Tailwind + component classes
        ├── App.tsx             # Router with guards
        ├── react-app-env.d.ts
        ├── types/
        │   └── index.ts        # TypeScript interfaces
        ├── context/
        │   └── AuthContext.tsx  # Auth state provider
        ├── hooks/
        │   └── useNotifications.ts
        ├── services/
        │   └── api.ts          # Axios client + all API modules
        ├── components/
        │   ├── Layout.tsx      # Sidebar + top bar
        │   ├── Dashboard.tsx   # Main dashboard view
        │   ├── AnalyticsChart.tsx
        │   ├── ThreadEditor.tsx
        │   └── PricingCard.tsx
        └── pages/
            ├── Login.tsx
            ├── Signup.tsx
            ├── Settings.tsx    # Profile, password, notifications, danger zone
            ├── Posts.tsx       # Post list with filters + pagination
            ├── Billing.tsx     # Pricing cards + Stripe portal
            ├── Analytics.tsx   # Charts, top posts, CSV export
            ├── Calendar.tsx    # Content calendar with scheduling
            ├── Admin.tsx       # Admin dashboard + user management
            └── Help.tsx        # FAQ accordion + support
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional, for containerized setup)

### Quick Start (Docker)

```bash
# Clone the repository
git clone https://github.com/your-org/influence-io.git
cd influence-io

# Copy environment files
cp .env.example .env
cp server/.env.example server/.env

# Edit .env with your API keys (Stripe, OpenAI, SMTP)

# Start all services
docker-compose up -d

# The app will be available at:
# Frontend: http://localhost:3000
# Backend:  http://localhost:5000
# API:      http://localhost:5000/api
```

### Local Development

```bash
# Backend
cd server
cp .env.example .env
npm install
npm run dev

# Frontend (in a new terminal)
cd client
npm install
npm start
```

### Database Setup

The database tables are automatically created on server startup via `initDB()`. Tables include:

- **users** — Authentication, profiles, subscription state
- **posts** — Content with scheduling, engagement tracking, AI flags
- **subscriptions** — Stripe subscription records
- **analytics** — Daily metric snapshots
- **notifications** — In-app notification system
- **audit_logs** — Action tracking for admin

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login with credentials |
| GET | `/api/auth/me` | Get current user |
| PATCH | `/api/auth/profile` | Update profile |
| PATCH | `/api/auth/password` | Change password |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password with token |
| POST | `/api/auth/verify-email` | Verify email address |
| DELETE | `/api/auth/account` | Deactivate account |

### Posts & AI
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/posts` | Auth | Create post |
| GET | `/api/posts` | Auth | List posts (paginated, filterable) |
| GET | `/api/posts/:id` | Auth | Get single post |
| PATCH | `/api/posts/:id` | Auth | Update post |
| DELETE | `/api/posts/:id` | Auth | Delete post |
| GET | `/api/posts/stats` | Auth | Post statistics |
| POST | `/api/ai/generate` | Pro+ | Generate AI thread |
| POST | `/api/ai/hooks` | Pro+ | Generate hook variations |
| POST | `/api/ai/improve` | Pro+ | Improve existing content |
| POST | `/api/ai/analyze` | Pro+ | Sentiment analysis |

### Subscriptions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subscriptions/plans` | List available plans |
| POST | `/api/subscriptions/create` | Create checkout session |
| GET | `/api/subscriptions` | Get current subscription |
| POST | `/api/subscriptions/portal` | Create Stripe portal session |
| POST | `/api/subscriptions/cancel` | Cancel subscription |
| GET | `/api/subscriptions/history` | Billing history |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/dashboard` | Dashboard statistics |
| GET | `/api/analytics/engagement` | Engagement over time |
| GET | `/api/analytics/top-posts` | Top performing posts |
| GET | `/api/analytics/platforms` | Platform breakdown |
| GET | `/api/analytics/export` | Export data (JSON/CSV) |

### Admin
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/stats` | Admin | Platform statistics |
| GET | `/api/admin/users` | Admin | List all users |
| GET | `/api/admin/users/:id` | Admin | User details |
| PATCH | `/api/admin/users/:id/role` | Admin | Change user role |
| PATCH | `/api/admin/users/:id/toggle-active` | Admin | Activate/deactivate |
| GET | `/api/admin/audit-logs` | Admin | View audit logs |

## Testing

```bash
cd server
npm test                # Run all tests
npm run test:watch      # Watch mode
npm run test -- --coverage  # With coverage
```

## Environment Variables

See `.env.example` for the full list. Required for production:

- `JWT_SECRET` — Secure random string for token signing
- `STRIPE_SECRET_KEY` — Stripe API secret key
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret
- `OPENAI_API_KEY` — OpenAI API key for AI features
- `SMTP_PASSWORD` — Email service credentials

## Deployment

### Cloudflare Pages (Frontend)

This project deploys the React client to Cloudflare Pages.

- **Build command:** `npm run build`
- **Build output directory:** `build`
- **Root directory:** `client`
- **Environment variable:** `REACT_APP_API_URL` should point to the deployed backend API

The `client/public/_redirects` file is included so React Router routes work on refresh.

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong `JWT_SECRET`
- [ ] Configure all Stripe keys and webhook secret
- [ ] Set up PostgreSQL with SSL
- [ ] Configure Redis for session caching
- [ ] Set up SendGrid or SMTP for emails
- [ ] Enable CSP headers (pre-configured in app.ts)
- [ ] Set up SSL/TLS (Nginx handles this in Docker setup)
- [ ] Configure rate limiting
- [ ] Set up monitoring and logging

## Security Features

- **Helmet.js** — HTTP security headers + CSP
- **CORS** — Configured origins
- **Rate Limiting** — Per-endpoint (general, auth, AI)
- **JWT Authentication** — Token-based auth with expiry
- **bcrypt** — Password hashing with 12 salt rounds
- **Input Validation** — express-validator on routes
- **SQL Injection Prevention** — Parameterized queries via pg
- **XSS Prevention** - Input sanitization helpers
- **Role-Based Access** — user/moderator/admin roles

## License

MIT License. See [LICENSE](LICENSE) for details.