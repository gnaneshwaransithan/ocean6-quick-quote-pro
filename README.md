# Ocean6 Holidays – Quick Quote Pro

Production-grade internal quotation, live costing, pricing configuration, and client management web application built for **Ocean6 Holidays**.

## Stack

- **Next.js (App Router)** + **React 19** + **TypeScript**
- **Tailwind CSS v4** (brand palette derived from `public/ocean6-logo.png`: `#082154` navy, `#0B6E99` ocean blue, `#0E9AA7` teal, `#F5A623` amber)
- **PostgreSQL** + **Prisma ORM**
- **Decimal.js** precision costing engine (decoupled from UI)
- **Zod** validation + **libphonenumber-js** international WhatsApp validation
- **pdf-lib** A4 portrait PDF generation (embeds official Ocean6 logo)
- **WhatsApp Click-to-Chat** (`https://wa.me/...`) with manual share confirmation logging
- **Recharts** analytics & executive dashboards
- **Vitest** automated test suite (all 25+ business-rule test cases)

## Setup Instructions

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   Copy `.env.example` to `.env` and set your PostgreSQL `DATABASE_URL` and a strong `AUTH_SECRET` (`openssl rand -base64 32`):
   ```bash
   cp .env.example .env
   ```

3. **Generate Prisma client & run migrations**
   ```bash
   npm run prisma:generate
   npm run prisma:migrate -- --name init
   ```

4. **Seed reference pricing & blackout rules**
   ```bash
   npm run prisma:seed
   ```
   *(No default user credentials are created by the seed script.)*

5. **Bootstrap the initial Super Admin account**
   Set `SETUP_ADMIN_NAME`, `SETUP_ADMIN_EMAIL`, and `SETUP_ADMIN_PASSWORD` (10+ characters) in `.env`, then run:
   ```bash
   npm run setup:admin
   ```

6. **Run development server**
   ```bash
   npm run dev
   ```

7. **Run automated tests & build**
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```

## Security & Roles

All permissions are enforced **server-side** on API routes and data queries:

- **SUPER_ADMIN**: Full system access, pricing config, blackouts, user management, audit logs, financial analytics, data exports, overrides & approvals.
- **MANAGER**: Team quotation access, blackout management, permitted overrides/approvals, financial analytics, CSV export.
- **SALES_EXECUTIVE**: Create/save/share quotations, view assigned guests & history, update statuses. Internal costs, markup %, and gross profit are stripped server-side before returning API responses.

## Core API Endpoints

| Route | Method | Description |
|---|---|---|
| `/api/health` | GET | Database & app health check |
| `/api/auth/login` | POST | Email/password login (sets HTTP-only signed session cookie) |
| `/api/auth/logout` | POST | Clears session cookie & logs audit event |
| `/api/auth/me` | GET | Current authenticated user session |
| `/api/quotations` | GET / POST | List/search quotations or create/draft with atomic `O6H-YYYY-NNNNN` ID & immutable snapshot |
| `/api/quotations/[id]` | GET / PATCH | View quotation, update status/remarks, approve discount, or archive |
| `/api/quotations/[id]/pdf` | GET | Download client-safe A4 portrait PDF with Ocean6 logo |
| `/api/quotations/[id]/share` | POST / PATCH | Log WhatsApp Click-to-Chat opening & manually confirm shared |
| `/api/quotations/[id]/duplicate` | POST | Duplicate quotation with a new unique ID |
| `/api/quotations/[id]/revise` | POST | Create incremented revision (`-R2`, `-R3`, ...) preserving previous version |
| `/api/quotations/export` | GET | CSV export (Manager / Super Admin) |
| `/api/guests` | GET / PATCH | Normalized E.164 guest CRM & notes |
| `/api/pricing/config` | GET / PATCH | Commercial rules & rates (PATCH Super Admin only, audited) |
| `/api/blackouts` | GET / POST | Blackout & peak-season rules (Manager / Super Admin) |
| `/api/blackouts/[id]` | PATCH / DELETE | Toggle/edit/delete blackout rules |
| `/api/analytics` | GET | Date-filtered KPIs & charts (financials restricted to Manager/Admin) |
| `/api/users` | GET / POST | Team management (Super Admin) |
| `/api/users/[id]` | PATCH | Update user role/status/password |
| `/api/audit-logs` | GET | Audit trail viewer (Super Admin) |
