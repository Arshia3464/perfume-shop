# House of Royal (`perfume-shop`)

A full-stack luxury fragrance & decant e-commerce platform (**House of Royal / عطر رویال**) engineered with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **PostgreSQL 16**, **Drizzle ORM**, **Better Auth**, and **RustFS** (S3-compatible object storage).

Built from the ground up with a Persian (`dir="rtl"`) editorial luxury storefront, server-authoritative transactional checkout, customer account dashboard, and a role-gated Studio Admin panel—packaged for reproducible multi-stage Docker Compose deployment and automated CI verification.

---

## Screenshots

| Storefront Hero Carousel | Fragrance Catalog & Filtering |
| :---: | :---: |
| ![Storefront Hero Carousel](public/screenshots/Pasted%202026-12-06%20at%209.21.24%20AM.png) | ![Fragrance Catalog](public/screenshots/Pasted%202026-12-06%20at%209.22.27%20AM.png) |
| *RTL editorial hero carousel backed by admin-managed `slider_item` records* | *SSR catalog (`/products`) with keyword search, gender/season filters & sorting* |

| Product Detail Page | Studio Admin Dashboard |
| :---: | :---: |
| ![Product Detail Page](public/screenshots/Pasted%202026-12-06%20at%209.24.08%20AM.png) | ![Studio Admin Dashboard](public/screenshots/Pasted%202026-12-06%20at%209.23.21%20AM.png) |
| *Bottle metadata, olfactory story tabs, stock badge, wishlist & cart controls* | *Role-gated `/admin` workspace with KPIs, low-stock alerts & recent orders* |

---

## Architecture Overview

```mermaid
flowchart LR
  Browser["Browser (RTL Storefront & Studio Admin)"] --> NextApp["Next.js 16 App Router (SSR + Server Actions)"]
  NextApp -->|"Drizzle ORM (SQL & Transactions)"| Postgres[("PostgreSQL 16")]
  NextApp -->|"Better Auth (Cookies & RBAC)"| Postgres
  NextApp -->|"@aws-sdk/client-s3 (S3_INTERNAL_ENDPOINT)"| RustFS[("RustFS S3 Storage")]
  Browser -->|"Public Read Asset URLs (S3_ENDPOINT)"| RustFS
```

---

## Engineering Highlights & Technical Decisions

- **Server-Authoritative Transactional Checkout (`src/app/actions/order.ts`)**
  - Validates Persian shipping fields, 11-digit Iranian mobile numbers (`09...`), and 10-digit postal codes using **Zod** (`src/lib/validation.ts`).
  - Executes checkout inside a single `db.transaction`: re-fetches authoritative `cart_item` + `product` prices from PostgreSQL (ignoring client-submitted totals), atomically verifies and decrements inventory via conditional SQL (`gte(product.stock, item.quantity)`), snapshots purchased line items (`snapshotName`, `snapshotBrand`, `snapshotImage`, `snapshotVolumeMl`, `priceAtPurchase`) so historical invoices remain immutable, and clears the user's cart.
- **Defense-in-Depth Role-Based Access Control (`src/lib/session.ts`, `src/app/admin/layout.tsx`)**
  - Enforces authentication and `role === "admin"` authorization via `requireUser()` and `requireAdmin()` across both server layouts and every mutating Server Action (`orders`, `products`, `sliders`, `members`).
- **Dual-Endpoint S3 Media Pipeline (`src/lib/s3.ts`, `src/lib/images.ts`)**
  - Supports separate internal Docker network routing (`S3_INTERNAL_ENDPOINT`, e.g., `http://storage:9000`) for server-side uploads/deletes and public browser delivery (`S3_ENDPOINT` / `S3_PUBLIC_URL`).
  - Validates uploaded files (`image/jpeg`, `image/png`, `image/webp`, `image/avif`, max 5 MB), assigns collision-safe keys, deletes orphaned S3 objects when products or sliders are updated/removed, and safely resolves both S3 keys and external URLs via `resolveImageUrl`.
- **URL-Driven SSR Catalog & RTL Design System (`src/app/products`, `src/lib/validation.ts`)**
  - Catalog search (`q`), gender (`men` | `women` | `unisex`), season (`spring` | `summer` | `autumn` | `winter` | `all-season`), and sorting (`newest` | `price-asc` | `price-desc`) are normalized on the server from URL search parameters for shareable, bookmarkable state.
  - Styled with Tailwind CSS v4, Framer Motion animations, and local `@fontsource/vazirmatn` Persian typography.
- **Reproducible Docker Stack & CI Parity (`Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`)**
  - Uses a 4-stage `Dockerfile` (`deps` → `migrator` → `builder` → `runner`) producing a minimal non-root Next.js `standalone` image.
  - Automatically initializes PostgreSQL 16, RustFS, public-read bucket policies (`storage-init`), and Drizzle SQL migrations (`migrate`), with an isolated `seed` Compose profile so restarts never overwrite live data.

---

## Core Features

### Customer Storefront
- **Editorial Landing Page (`/`):** Dynamic hero slider carousel, curated featured collections, and brand story (`/about`).
- **Searchable Catalog (`/products` & `/products/[id]`):** Multi-facet filtering, price/recency sorting, stock visibility, and detailed fragrance breakdowns.
- **Cart, Wishlist & Checkout (`/cart`, `/checkout/success`):** Persistent PostgreSQL-backed cart and wishlist with Cash-on-Delivery order placement.
- **Customer Dashboard (`/dashboard`):** Profile overview, saved wishlist items, and historical order invoices with item snapshots.
- **Authentication (`/login`):** Session-cookie sign-in and sign-up powered by Better Auth.

### Studio Admin Panel (`/admin`)
- **Overview Dashboard (`/admin`):** Live KPI summary (users, catalog count, orders), low-stock inventory warnings, and latest orders.
- **Product Management (`/admin/products`):** Full CRUD for fragrances with S3 image upload and automatic cleanup.
- **Hero Slider Management (`/admin/sliders`):** Configure landing page carousel slides, copy, ordering, active status, and linked products.
- **Order Fulfillment (`/admin/orders`):** Inspect customer shipping details and transition order statuses (`pending`, `processing`, `paid`, `shipped`, `delivered`, `cancelled`).
- **Member & Diagnostics Views (`/admin/members`, `/admin/diagnostics`):** Manage user roles/accounts and verify runtime system health.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework & Runtime** | Next.js 16.2 (App Router, `standalone` output), React 19, TypeScript 5 |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion 12, `@fontsource/vazirmatn` |
| **Database & ORM** | PostgreSQL 16, Drizzle ORM (`drizzle-kit` SQL migrations) |
| **Authentication** | Better Auth 1.6 (HTTP-only session cookies, credential auth, RBAC) |
| **Object Storage** | RustFS (S3-compatible) + `@aws-sdk/client-s3` |
| **Validation & State** | Zod 4 (env, forms, actions), Zustand 5 |
| **Testing & Quality** | Vitest 5, ESLint 9, `tsc --noEmit`, GitHub Actions |
| **Containerization** | Multi-stage Docker & Docker Compose |

---

## Database Schema Overview

Defined in [`src/db/schema.ts`](src/db/schema.ts) and managed via Drizzle migrations in [`drizzle/`](drizzle/):

- **Auth & RBAC:** `user` (`role`: `"user" | "admin"`), `session`, `account`, `verification`
- **Catalog & Merchandising:** `product` (price, stock, brand, gender, season, `volume_ml`, S3 image key), `slider_item`
- **Shopping & Fulfillment:** `cart_item`, `wishlist_item`, `order` (shipping details + status), `order_item` (price & product snapshot fields)

---

## Project Structure

```text
src/
├── env.ts                    # Zod-validated runtime environment configuration
├── app/
│   ├── actions/              # Checkout, order status & member Server Actions
│   ├── admin/                # Role-gated Studio Admin (products, orders, sliders, members, diagnostics)
│   ├── api/auth/             # Better Auth catch-all API route handler
│   ├── about/                # Brand story page
│   ├── cart/                 # Persistent cart & Cash-on-Delivery checkout
│   ├── checkout/success/     # Order confirmation page
│   ├── dashboard/            # Customer profile, wishlist & order history
│   ├── login/                # Sign-in & registration portal
│   └── products/             # SSR catalog (search/filter/sort) & product detail pages
├── components/               # Storefront UI (Navbar, Hero, Featured, AuthGatewayModal, Footer)
├── db/
│   ├── index.ts              # PostgreSQL + Drizzle client
│   ├── schema.ts             # Relational schema definitions
│   └── seed.ts               # Deterministic seeder (users, S3 images, products, sliders, orders)
└── lib/
    ├── __tests__/            # Vitest unit tests (images, session guards, validation & totals)
    ├── auth.ts               # Better Auth server config with Drizzle adapter
    ├── auth-client.ts        # Better Auth client helper
    ├── images.ts             # S3 key extraction & URL resolver
    ├── s3.ts                 # Shared S3Client, upload validation & delete helpers
    ├── session.ts            # Server session & admin role guards
    └── validation.ts         # Shared Zod schemas, catalog filter normalizer & order math
```

---

## Getting Started

### Option 1: Local Development (`pnpm dev` + Dockerized Infra)

Run PostgreSQL 16 and RustFS in containers while iterating locally with Next.js hot reload:

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

3. **Start PostgreSQL & RustFS (with automatic public-read bucket initialization):**
   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

4. **Apply database migrations and seed sample data:**
   ```bash
   pnpm run db:migrate
   pnpm run db:seed
   ```

5. **Start the development server:**
   ```bash
   pnpm run dev
   ```
   - Storefront: `http://localhost:3000`
   - RustFS Web Console: `http://localhost:9001`

---

### Option 2: Full Production Stack (Docker Compose)

Build and run the complete containerized stack (PostgreSQL 16, RustFS, bucket initializer, Drizzle migrator, and the Next.js standalone server) with zero external registry dependencies:

```bash
cp .env.production.example .env
# Edit .env: set BETTER_AUTH_SECRET (e.g. `openssl rand -base64 32`), APP_URL, S3_PUBLIC_URL, and credentials

docker compose up -d --build
```

Optionally populate the database and RustFS bucket with curated perfumes, hero sliders, orders, and demo accounts:

```bash
docker compose run --rm seed
```

---

## Seeded Demo Accounts

Running `db:seed` creates deterministic test accounts (shared password for all seeded accounts: **`admin123456`**):

| Role | Email | Description |
| --- | --- | --- |
| `admin` | `admin@example.com` | Full access to `/admin` Studio dashboard |
| `user` | `sara@example.com` | Customer with seeded cart, wishlist & orders |
| `user` | `kian@example.com` | Customer with active order & cart |
| `user` | `elena@example.com` | Customer with shipped order & wishlist |

*(Additional seeded customer accounts: `navid@example.com`, `mahan@example.com`, `negar@example.com`, `reza@example.com`.)*

---

## Scripts, Testing & CI

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start Next.js development server |
| `pnpm run build` | Build production bundle (`output: "standalone"`) |
| `pnpm run start` | Start production Next.js server |
| `pnpm run lint` | Run ESLint across the codebase |
| `pnpm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `pnpm run test` | Run Vitest unit test suite (`src/lib/__tests__`) |
| `pnpm run db:generate` | Generate Drizzle SQL migration files |
| `pnpm run db:migrate` | Apply Drizzle migrations to `DATABASE_URL` |
| `pnpm run db:studio` | Open Drizzle Studio database inspector |
| `pnpm run db:seed` | Seed demo users, S3 assets, products, sliders & orders |

On every push and pull request to `main`, [GitHub Actions CI](.github/workflows/ci.yml) runs `lint`, `typecheck`, `test`, `db:migrate` (against a live PostgreSQL 16 service), and a full `NODE_ENV=production pnpm run build`.

---

## Environment Variables

See [`.env.example`](.env.example) (local development) and [`.env.production.example`](.env.production.example) (Docker Compose production):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | `32+` char secret for signing Better Auth sessions |
| `BETTER_AUTH_URL` | Public application origin (e.g. `http://localhost:3000`) |
| `S3_ENDPOINT` | Public/browser-reachable RustFS or S3-compatible endpoint |
| `S3_INTERNAL_ENDPOINT` | Optional internal Docker network URL used by Node for uploads/deletes |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | S3 storage credentials |
| `S3_BUCKET_NAME` | Target S3 bucket name (default: `perfumes`) |
