# StyleFlow Retail – Backend

Enterprise-grade Node.js backend for Retail Footwear Billing SaaS.

## Tech Stack

- **Node.js** (LTS 20+)
- **Express.js**
- **MySQL** (mysql2)
- **JWT** (access + refresh, httpOnly cookie for refresh)
- **bcrypt** (password hashing)
- **UUID** primary keys
- **Clean Architecture** (DDD-style)
- **REST APIs**
- **Winston** (logging)
- **Joi** (validation)
- **Swagger** (API docs)

## Project Structure

```
src/
  domain/           # Entities & repository interfaces
  application/      # Services & use-cases
  infrastructure/   # DB
  interfaces/       # Controllers, routes, validators, middlewares
  config/
  utils/
  tests/
```

## Setup

### Prerequisites

- Node.js 20+
- MySQL 8

### Environment

Copy `.env.example` to `.env` and set:

```bash
cp .env.example .env
```

Required variables:

- `MYSQL_*` – MySQL connection
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (min 32 chars in production)
- `CORS_ORIGINS` – Comma-separated allowed origins
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` – Google OAuth credentials
- `GOOGLE_TOKEN_ENCRYPTION_KEY` – base64-encoded 32-byte key for OAuth token encryption
- `GOOGLE_BUSINESS_SYNC_ENABLED=true` – enable six-hour review synchronization

Generate an encryption key with:

```bash
openssl rand -base64 32
```

### Database

Create database and run migrations:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS styleflow_retail;"
npm run migrate
```

For an existing database, run `../database/migrations/2026-12-04-add-invoice-date.sql` once to add invoice-date storage.
Before deploying the audit-log backend, run `../database/migrations/2026-12-04-add-admin-audit-logs.sql` once on the existing database. Audit events begin after the updated backend is deployed; prior actions are not backfilled. Entries are admin-readable and retained for 30 days.

### Install & Run

```bash
npm install
npm run dev
```

Build the backend on a machine with development dependencies installed, then deploy the generated `backend/dist/` directory to the application root. The cPanel Node.js environment may not include TypeScript, so do not build there.

After deploying `dist/`, run `npm run restart:litespeed` from the cPanel backend directory. It writes `tmp/restart.txt` under `LITESPEED_APP_ROOT`, `PASSENGER_APP_ROOT`, or (by default) the backend directory, then polls `/health` until the process start time changes. Set `LITESPEED_APP_ROOT` to cPanel's application root (relative paths are resolved from the account home) and `LITESPEED_HEALTH_URL` if the defaults do not match your deployment. The command exits with an error if it cannot verify a new instance within 30 seconds.

- API: http://localhost:3001
- Swagger: http://localhost:3001/api-docs
- Health details (process/runtime/database): http://localhost:3001/health
- Readiness (returns 503 if the database is unavailable): http://localhost:3001/health/ready
- Admin audit history: `GET /api/audit-logs` (admin role required; supports `page`, `limit`, `action`, `resource`, and `search`)
- Metrics: http://localhost:3001/metrics

## API Overview

| Module        | Base Path     | Auth |
|---------------|---------------|------|
| Auth          | `/api/auth`   | No   |
| Users         | `/api/users`  | Admin |
| Customers     | `/api/customers` | JWT |
| Invoices      | `/api/invoices`  | JWT |
| Measurements  | `/api/measurements` | JWT |
| Expenses      | `/api/expenses`   | JWT |
| Purchases     | `/api/purchases`  | JWT |
| Stock         | `/api/stock`     | JWT |
| Reports       | `/api/reports`   | JWT |
| Settings      | `/api/settings`  | JWT |

### Auth

- `POST /api/auth/login` – Login (returns accessToken; refreshToken in httpOnly cookie)
- `POST /api/auth/logout` – Logout (clears cookie)
- `POST /api/auth/refresh` – Refresh tokens (body or cookie)

Send access token: `Authorization: Bearer <accessToken>`.

### Google Business Profile reviews

Google review management is available only to admin users through `/api/admin/google/*` and `/api/admin/google-reviews/sync`.
The OAuth callback is `/api/admin/google/auth/callback`; it is protected by a short-lived server-side OAuth state value.
Public websites should use `GET /api/testimonials?page=1&limit=10` and never call Google APIs directly.

After configuring the environment, run `npm run migrate`, then use `GET /api/admin/google/auth/url` to connect Google,
select an account and location, and call the sync endpoint. OAuth tokens are encrypted in the backend and are never returned.

### Human-readable codes

- Invoices: `INV0001`, `INV0002`, …
- Expenses: `EXP0001`, …
- Measurements: `MEA0001`, …
- Stock logs: `STK0001`, …
- Purchases: `PUR0001`, …

## Tests

```bash
npm test
```

Target: ≥70% coverage (unit + integration).

## Security

- Helmet, CORS whitelist
- Parameterized queries (SQL injection prevention)
- Password strength (min 8 chars, upper, lower, number, special)
- XSS protection via Helmet and safe responses

## License

Proprietary.
