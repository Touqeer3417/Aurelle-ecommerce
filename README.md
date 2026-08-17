# Aurelle — Production-Ready E-Commerce Platform

A full-stack e-commerce platform for a modern retail brand, built with Next.js 14 (App Router),
PostgreSQL, Prisma, Auth.js, Stripe and Cloudinary. Includes a complete customer storefront and a
role-protected admin dashboard.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture](#architecture)
4. [Project structure](#project-structure)
5. [Environment variables](#environment-variables)
6. [Local setup](#local-setup)
7. [Database setup & migrations](#database-setup--migrations)
8. [Seed data](#seed-data)
9. [Stripe setup](#stripe-setup)
10. [Cloudinary setup](#cloudinary-setup)
11. [Google OAuth setup](#google-oauth-setup)
12. [Resend (email) setup](#resend-email-setup)
13. [Running the application](#running-the-application)
14. [Testing](#testing)
15. [Deployment](#deployment)
16. [Demo accounts](#demo-accounts-development-only)
17. [Production security notes](#production-security-notes)
18. [Known limitations](#known-limitations)

---

## Features

### Customer storefront
- Home page with hero, featured categories/products, promo banner, best sellers, testimonials and newsletter signup
- Product catalog with **server-side search, filtering (category / price range / size / color / availability), sorting and pagination** (20 per page)
- Product detail pages with image gallery, size/color variant selection, stock states, quantity selector, Add to Cart / Buy Now, related products and JSON-LD structured data
- Shopping cart that works for **guests (localStorage)** and **logged-in users (PostgreSQL)**, merged intelligently at login
- Multi-step checkout (shipping → payment → review) with server-side price/stock re-validation
- Payment via **Stripe Checkout** or **Cash on Delivery**
- Order history with a **visual tracking timeline** (Placed → Confirmed → Shipped → Delivered)
- Account system: email/password signup & login, Google OAuth, forgot/reset password
- Transactional emails: order confirmation, payment confirmation, status updates

### Admin dashboard (`/admin`)
- KPI cards (revenue, orders, customers, products)
- Recharts analytics: revenue & orders over the last 30 days, best-selling products
- Product management: create/edit/delete, multiple Cloudinary images with preview, variants (size/color/SKU/price/stock), compare-at pricing, featured flag
- Inventory management with inline stock editing and low-stock highlighting (`stock < 5`)
- Order management: filter by status, update status (customer is emailed automatically), cancellation restores stock
- Customer management: order counts, lifetime spend, per-customer order history
- Category management with delete protection for categories that still contain products

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router), React 18, TypeScript (strict) |
| Styling | Tailwind CSS, shadcn/ui-style components, Radix primitives |
| Database | PostgreSQL + Prisma ORM |
| Auth | Auth.js v5 (credentials + Google OAuth, JWT sessions, RBAC) |
| Payments | Stripe Checkout + signature-verified webhooks, COD |
| Images | Cloudinary |
| Email | Resend (graceful fallback to console logging) |
| Client state | Zustand (cart) |
| Validation | Zod (client + server) |
| Charts | Recharts |
| Tests | Vitest |

## Architecture

- **Server-first**: pages are React Server Components; client components are used only for interactivity (cart, filters, forms, charts).
- **Server actions** (`actions/`) own all mutations. Every admin action re-verifies the caller's role — middleware and layouts are defense-in-depth, never the only guard.
- **Money is never trusted from the client.** Checkout re-fetches products, re-reads prices and stock, and recomputes totals in the database transaction that creates the order.
- **Oversell protection**: stock is decremented with conditional `updateMany (... WHERE stock >= qty)` inside the order transaction; a zero-count update aborts the whole transaction.
- **Payment authority is the Stripe webhook** (`/api/webhooks/stripe`). The `checkout.session.completed` event (signature-verified) is the only thing that marks an order `PAID`. Client redirects never confirm payment.
- **Order price snapshots**: `OrderItem` stores name, variant label, image and unit price at purchase time, so later product edits never rewrite history.
- **Email abstraction** (`lib/email.ts`): without `RESEND_API_KEY`, emails are skipped with a clear server-side log line — the app never claims an email was sent when it wasn't.

## Project structure

```text
├── app/
│   ├── (store)/            # storefront: home, products, product, cart, checkout, orders
│   ├── (auth)/             # login, signup, forgot/reset password
│   ├── admin/              # dashboard, products, orders, inventory, customers, categories
│   ├── api/
│   │   ├── auth/[...nextauth]/
│   │   ├── upload/         # admin-only Cloudinary upload
│   │   └── webhooks/stripe/
│   ├── layout.tsx, globals.css, sitemap.ts, robots.ts
├── actions/                # server actions (product, category, cart, order, admin, auth, newsletter)
├── components/
│   ├── ui/                 # shadcn/ui-style primitives
│   ├── store/ product/ cart/ checkout/ orders/ admin/ shared/
├── lib/                    # prisma, auth, stripe, cloudinary, email, validations, pricing, cart utils…
├── hooks/use-cart.ts       # Zustand cart store (persisted for guests)
├── prisma/                 # schema.prisma + seed.ts
├── tests/                  # Vitest unit tests
├── middleware.ts           # edge RBAC for /admin and /orders
└── .env.example
```

## Environment variables

Copy `.env.example` to `.env` and fill in the values. All secrets stay server-side; only
`NEXT_PUBLIC_*` variables are exposed to the browser.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Auth.js session secret (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `STRIPE_SECRET_KEY` / `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe API keys |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Image storage |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Transactional email |
| `NEXT_PUBLIC_APP_URL` | Absolute app URL (Stripe redirects, sitemap, emails) |

## Local setup

```bash
npm install
cp .env.example .env   # then fill in the values
```

## Database setup & migrations

Any PostgreSQL 14+ database works (local, Neon, Supabase).

```bash
npm run prisma:migrate     # create schema (dev)
# or, on a hosted/production database:
npm run prisma:deploy
```

## Seed data

```bash
npm run prisma:seed
```

Creates the demo admin/customer accounts, 5 categories, 24 realistic products with variants,
and a spread of historical orders so the dashboard charts render meaningfully.

## Stripe setup

1. Create a Stripe account → copy your **test** API keys into `.env`.
2. For local webhooks, install the Stripe CLI and run:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
   Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.
3. Test card: `4242 4242 4242 4242`, any future expiry, any CVC.
4. If `STRIPE_SECRET_KEY` is not set, the checkout automatically falls back to offering COD only.

## Cloudinary setup

1. Create a free Cloudinary account.
2. Copy **Cloud name**, **API Key** and **API Secret** from the dashboard into `.env`.
3. Admin product images are uploaded to the `aurelle/products` folder, with automatic
   quality/format optimization. Without these variables, the upload endpoint returns a clear
   503 "not configured" error instead of failing silently.

## Google OAuth setup

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** (Web).
2. Authorized redirect URI: `${NEXT_PUBLIC_APP_URL}/api/auth/callback/google`
   (locally: `http://localhost:3000/api/auth/callback/google`).
3. Copy the client ID/secret into `.env`.

## Resend (email) setup

1. Create a Resend account and an API key.
2. For production, verify your sending domain and set `RESEND_FROM_EMAIL` to an address on it.
   Without a verified domain you can use the default `onboarding@resend.dev` for testing.
3. Without `RESEND_API_KEY`, emails are logged server-side and skipped.

## Running the application

```bash
npm run dev        # http://localhost:3000
npm run build      # production build (runs prisma generate first)
npm start          # serve the production build
```

## Testing

```bash
npm test           # Vitest unit tests (pricing, cart merge, validation, authorization)
npm run typecheck  # strict TypeScript
npm run lint       # ESLint
```

## Deployment (Vercel + Neon)

1. **Database (Neon)**: create a project, copy the pooled connection string into `DATABASE_URL`.
2. **Vercel**: import the repo, add every variable from `.env.example` (with production values).
3. Run migrations against the production DB: `npm run prisma:deploy` (locally, with the production `DATABASE_URL`), then optionally `npm run prisma:seed`.
4. **Stripe**: create a webhook endpoint `https://yourdomain.com/api/webhooks/stripe` listening to
   `checkout.session.completed` and `checkout.session.expired`; set `STRIPE_WEBHOOK_SECRET`.
5. Set `NEXT_PUBLIC_APP_URL=https://yourdomain.com` and add the production Google redirect URI.

## Demo accounts (development only)

Created by the seed script — **never use these credentials in production**:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@aurelle.test` | `Admin123!` |
| Customer | `customer@aurelle.test` | `Customer123!` |

## Production security notes

- Passwords are hashed with bcrypt (cost 12). OAuth users have no password.
- RBAC is enforced in three layers: middleware (edge), the admin layout (server session check), and every admin server action.
- All secrets are read from environment variables; nothing sensitive ships to the client.
- Checkout ignores client prices/quantities-as-prices entirely; totals are recomputed server-side.
- Stripe webhooks are signature-verified; payment confirmation never comes from the browser.
- Rate limiting and CAPTCHA are intentionally left to the hosting layer (e.g. Vercel WAF / Cloudflare) — add them before handling real traffic.

## Known limitations

- Stripe payments reserve stock at order creation. Abandoned Stripe checkouts expire via the
  `checkout.session.expired` webhook (payment marked FAILED); stock is restored when an admin
  cancels the order. A scheduled sweeper for stale PENDING orders is a sensible next step.
- Variant uniqueness for (product, size, color) is enforced at the application layer; PostgreSQL
  treats NULLs as distinct in unique indexes, so the composite DB constraint can't cover it alone.
- Refunds are marked `REFUNDED` on cancellation of paid orders, but the actual Stripe refund API
  call is not wired up — trigger it from the Stripe dashboard or extend `updateOrderStatus`.
- The storefront displays prices in USD only.
