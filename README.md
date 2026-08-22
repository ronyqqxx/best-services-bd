# Best Services BD

AI-powered marketplace for local services in Bangladesh. Providers log in with mobile OTP, subscribe to pricing tiers, pay with sandbox bKash / Nagad / card, extract listing drafts from PDF catalogs (OCR/text), and bulk-publish them. Admins moderate listings, users, plans, and payments.

## Stack

- **Frontend:** Next.js 16 App Router, TypeScript, Tailwind CSS 4
- **Backend:** Next.js Route Handlers (Node runtime)
- **Database:** SQLite via Prisma 7 (`better-sqlite3` adapter)
- **Auth:** 6-digit OTP, hashed codes, HTTP-only JWT cookie
- **OCR:** `pdf-parse` text extraction + structured catalog parser
- **Payments:** sandbox checkout for bKash, Nagad, SSLCommerz, and instant demo pay

## Quick start

```bash
cp .env.example .env
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts (OTP `123456` in development)

| Phone | Role |
| --- | --- |
| `01700000000` | Admin |
| `01800000000` | Provider (Growth plan) |
| `01900000000` | Provider (Free plan) |

## Product surface

| Area | Routes |
| --- | --- |
| Public marketplace | `/` `/services` `/services/[slug]` `/pricing` `/login` |
| Provider dashboard | `/dashboard` listings, OCR PDFs, bulk publish, billing, profile |
| Admin panel | `/admin` moderation, users, payments, plans |

## Pricing quotas

| Plan | Price | Listings | Featured | Bulk | OCR pages |
| --- | --- | --- | --- | --- | --- |
| Starter Free | ৳0 | 3 | 0 | — | 1 / month |
| Basic | ৳499 | 15 | 1 | 50 | 10 |
| Growth | ৳1,499 | 50 | 5 | 200 | 50 |
| Business | ৳3,999 | Unlimited | 20 | Unlimited | Unlimited |

Non-admin publishes land in **pending** until an admin publishes them.

## OCR catalog format

Upload a PDF, CSV, TXT, or JSON. Text catalogs work best with labeled blocks separated by `---`:

```
Title: Sofa shampooing
Category: cleaning
Price: 1800
District: Dhaka
Division: Dhaka
Description: 3-seater and chairs
---
```

A sample file lives at `public/sample-catalog.txt`. After extraction, use **Bulk publish drafts** (Basic plan or higher).

## Environment

See `.env.example`:

- `DATABASE_URL` — default `file:./dev.db`
- `AUTH_SECRET` — JWT signing secret
- `DEMO_OTP` — fixed OTP for local/demo (omit in production to generate random codes)

Wire a real SMS gateway in `src/app/api/auth/otp/request/route.ts` before production. Sandbox payments confirm through `POST /api/payments/complete`.

## Tests

```bash
npm test
```

Covers BD phone normalization, OTP hashing, catalog parsing, CSV bulk import, and plan quotas.
