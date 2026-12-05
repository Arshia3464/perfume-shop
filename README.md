# HouseHouse of Royal (`perfume-shop`)of Royal (`perfume-shop`)

A full-stack luxury fragrance & decant e-commerce platform (**House of Royal / عطر رویال**) built with Next.js 16 (App Router), React 19, TypeScript, Drizzle ORM, PostgreSQL, Better Auth, and S3-compatible object storage (RustFS).

Designed with a Persian (`dir="rtl"`) luxury editorial storefront, transactional checkout, customer dashboard, and role-gated studio admin panel, packaged for single-command Docker Compose deployment and automated CI verification.

---

## Key Highlights & Engineering Decisions

- **Server-Authoritative Transactional Checkout (`src/app/actions/order.ts`):**
  - Validates Persian shipping details, 11-digit mobile numbers (`09...`), and 10-digit postal codes with **Zod**.
  - Inside a single `db.transaction`, re-fetches authoritative `cartItem` + `product` prices from PostgreSQL (ignoring client-submitted totals), atomically decrements product stock (`gte(product.stock, item.quantity)`), snapshots purchased items into `orderItem`, and clears the cart.
- **Role-Based Access Control (`src/lib/session.ts`, `src/app/admin/layout.tsx`):**
  - Enforces authentication and `role === "admin"` checks in both server layouts and every admin Server Action (`products`, `sliders`, `orders`, `members`).
- **S3-Compatible Media Pipeline (`src/lib/s3.ts`, `src/lib/images.ts`):**
  - Uploads validated image files (`jpeg`, `png`, `webp`, `avif`, max 5 MB) with UUID-prefixed keys to **RustFS** (S3 API via `@aws-sdk/client-s3`), cleans up replaced/deleted assets, and resolves both raw S3 keys and external URLs cleanly through `resolveImageUrl`.
- **Storefront Catalog & UX:**
  - Server-rendered catalog (`/products`) with keyword search (`q`), gender & season filtering, and price/recency sorting via URL query parameters.
  - Persistent user cart, wishlist, order history snapshots, and dynamic hero slider management.
- **Quality & Deployment:**
  - Automated **Vitest** unit test suite, strict **ESLint** + **TypeScript** (`tsc --noEmit`), **GitHub Actions CI** (`.github/workflows/ci.yml`), and multi-stage **Docker Compose** stack with zero external image registry dependencies.

---
A full-stack luxury fragrance & decant e-commerce platform (**House of Royal / عطر رویال**) built with Next.js 16 (App Router), React 19, TypeScript, Drizzle ORM, PostgreSQL, Better Auth, and S3-compatible object storage (RustFS).

Designed with a Persian (`dir="rtl"`) luxury editorial storefront, server-authoritative transactional checkout, customer dashboard, and role-gated studio admin panel, packaged for single-command Docker Compose deployment and automated CI verification.

---

## Screenshots & Live Demo

> **Live Demo:** _Add your deployed URL here (e.g., `https://royalperfume.example.com`)_

<!-- Drop captured screenshots into `docs/screenshots/` and uncomment the table below -->
<!--
| Storefront Hero | Fragrance Catalog | Checkout Flow | Studio Admin |
| :---: | :---: | :---: | :---: |
| ![Hero](docs/screenshots/hero.png) | ![Catalog](docs/screenshots/catalog.png) | ![Checkout](docs/screenshots/checkout.png) | ![Admin](docs/screenshots/admin.png) |
-->

---

## Architecture Overview

```mermaid
flowchart LR
  Browser["Browser (RTL Storefront & Admin UI)"] --> NextApp["Next.js 16 App Router (Server Components & Actions)"]
  NextApp -->|"Drizzle ORM"| Postgres[("PostgreSQL 16")]
  NextApp -->|"Better Auth (Cookies & RBAC)"| Postgres
  NextApp -->|"@aws-sdk/client-s3 (Upload/Delete)"| RustFS[("RustFS S3 Storage")]
  Browser -->|"Public Read Image URLs"| RustFS
```

---

## Key Highlights & Engineering Decisions

- **Server-Authoritative Transactional Checkout (`src/app/actions/order.ts`):**
  - Validates Persian shipping details, 11-digit mobile numbers (`09...`), and 10-digit postal codes with **Zod**.
  - Inside a single `db.transaction`, re-fetches authoritative `cartItem` + `product` prices from PostgreSQL (ignoring client-submitted totals), atomically decrements product stock (`gte(product.stock, item.quantity)`), snapshots purchased items into `orderItem`, and clears the cart.
- **Role-Based Access Control (`src/lib/session.ts`, `src/app/admin/layout.tsx`):**
  - Enforces authentication and `role === "admin"` checks in both server layouts and every admin Server Action (`products`, `sliders`, `orders`, `members`).
- **S3-Compatible Media Pipeline (`src/lib/s3.ts`, `src/lib/images.ts`):**
  - Validates uploaded image files (`jpeg`, `png`, `webp`, `avif`, max 5 MB), assigns UUID-prefixed keys in **RustFS** (`@aws-sdk/client-s3`), cleans up replaced/deleted assets, and resolves both raw S3 keys and external URLs cleanly through `resolveImageUrl`.
- **Storefront Catalog & UX:**
  - Server-rendered catalog (`/products`) with keyword search (`q`), gender & season filtering, and price/recency sorting via URL query parameters.
  - Persistent user cart, wishlist, order history snapshots, and dynamic hero slider management.
- **Quality & Deployment:**
  - Automated **Vitest** unit test suite, strict **ESLint** + **TypeScript** (`tsc --noEmit`), **GitHub Actions CI** (`.github/workflows/ci.yml`), and multi-stage **Docker Compose** stack with zero external image registry dependencies.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework & UI** | Next.js 16.2 (App Router, `standalone` output), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, `@fontsource/vazirmatn` |
| **Database & ORM** | PostgreSQL 16, Drizzle ORM (`drizzle-kit` migrations) |
| **Authentication** | Better Auth (session cookies, role-based access) |
| **Object Storage** | RustFS (S3-compatible) + `@aws-sdk/client-s3` |
| **Validation & State** | Zod, Zustand |
| **Testing & CI** | Vitest, ESLint, `tsc --noEmit`, GitHub Actions |
| **Containers** | Docker multi-stage `Dockerfile`, Docker Compose |
| Layer | Technology |
| --- | --- |
| **Framework & UI** | Next.js 16.2 (App Router, `standalone` output), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, `@fontsource/vazirmatn` |
| **Database & ORM** | PostgreSQL 16, Drizzle ORM (`drizzle-kit` migrations) |
| **Authentication** | Better Auth (session cookies, role-based access) |
| **Object Storage** | RustFS (S3-compatible) + `@aws-sdk/client-s3` |
| **Validation & State** | Zod, Zustand |
| **Testing & CI** | Vitest, ESLint, `tsc --noEmit`, GitHub Actions |
| **Containers** | Docker multi-stage `Dockerfile`, Docker Compose |

---

## Project StructureProject Structure

```text
src/
├── app/
│   ├── actions/          # Checkout, order status, wishlist, member Server Actions
│   ├── admin/            # Role-gated Studio Admin (products, orders, sliders, members, diagnostics)
│   ├── api/auth/         # Better Auth catch-all route handler
│   ├── cart/             # Persistent cart & Cash-on-Delivery checkout
│   ├── checkout/success/ # Order confirmation page
│   ├── dashboard/        # Customer profile, wishlist, and historic order invoices
│   ├── products/         # SSR catalog (search/filter/sort) + product detail pages
│   └── login/            # Auth portal (sign-in & sign-up)
├── components/           # Storefront UI (Navbar, Hero, Featured collections, Footer)
├── db/
│   ├── index.ts          # PostgreSQL + Drizzle client
│   ├── schema.ts         # Users, sessions, products, cart, wishlist, orders, sliders
│   └── seed.ts           # Deterministic demo catalog, orders, and accounts seeder
└── lib/
    ├── __tests__/        # Vitest unit tests (images, session guards, validation/totals)
    ├── auth.ts           # Better Auth + Drizzle PostgreSQL adapter
    ├── env.ts            # Environment variable accessor
    ├── images.ts         # S3 key extraction & URL resolver
    ├── s3.ts             # Shared S3Client, upload & delete helpers
    ├── session.ts        # Server session & admin role guards
    └── validation.ts     # Shared Zod schemas & catalog/order pure helpers
```
```text
src/
├── app/
│   ├── actions/          # Checkout, order status, wishlist, member Server Actions
│   ├── admin/            # Role-gated Studio Admin (products, orders, sliders, members, diagnostics)
│   ├── api/auth/         # Better Auth catch-all route handler
│   ├── cart/             # Persistent cart & Cash-on-Delivery checkout
│   ├── checkout/success/ # Order confirmation page
│   ├── dashboard/        # Customer profile, wishlist, and historic order invoices
│   ├── products/         # SSR catalog (search/filter/sort) + product detail pages
│   └── login/            # Auth portal (sign-in & sign-up)
├── components/           # Storefront UI (Navbar, Hero, Featured collections, Footer)
├── db/
│   ├── index.ts          # PostgreSQL + Drizzle client
│   ├── schema.ts         # Users, sessions, products, cart, wishlist, orders, sliders
│   └── seed.ts           # Deterministic demo catalog, orders, and accounts seeder
└── lib/
    ├── __tests__/        # Vitest unit tests (images, session guards, validation/totals)
    ├── auth.ts           # Better Auth + Drizzle PostgreSQL adapter
    ├── env.ts            # Environment variable accessor
    ├── images.ts         # S3 key extraction & URL resolver
    ├── s3.ts             # Shared S3Client, upload & delete helpers
    ├── session.ts        # Server session & admin role guards
    └── validation.ts     # Shared Zod schemas & catalog/order pure helpers
```

---

## QuickQuick Start: Production Stack (Docker Compose)Start: Production Stack (Docker Compose)

BuildBuild andand runrun the entire stack (PostgreSQL, RustFS S3 storage + bucket initializer, Drizzle migrations, and the Next.js standalone server) directly from source on any server:entire stack (PostgreSQL, RustFS S3 storage + bucket initializer, Drizzle migrations, and the Next.js standalone server) directly from source on any server:

```bash
git clone https://github.com/Arshia3464/perfume-shop.git
cd perfume-shop

cp .env.production.example .env
# Edit .env: set BETTER_AUTH_SECRET (`openssl rand -base64 32`), APP_URL, S3_PUBLIC_URL, and passwords

docker compose up -d --build
```

OptionallyPopulate populatethe thedatabase database with sample perfumes, hero sliders, orders, and demo users:with sample perfumes, hero sliders, orders, and demo users:

```bash
dockerdocker compose run --rm seedcompose run --rm seed
```

> **Seeded Demo Accounts** (password for all seeded accounts: `admin123456`):
> - **Admin:** `admin@example.com`
> - **Customer:** `sara@example.com`
SeededDemoAccountsAllseededaccountssharepassword**`admin123456`**|Role | Email | Notes |
| --- | --- | --- |
| `admin` | `admin@com` | Full access to `/admin` Studio || `user` | `sara@example.com` | Customer with cart, wishlist & orders |
| `user` | `kian@example.com` | Customer with active order & cart |
| `user` | `elena@example.com` | Customer with shipped order & wishlist |*(Additional seeded customer accounts: `navid@example.com`, `mahan@example.com`, `negar@example.com`, `reza@example.com`.)*

---

#### LocalLocal DevelopmentDevelopment Setup

ForFor locallocal iterationiteration withwith hothot reloadreload (`pnpm(`pnpm dev`)dev`) backedbacked byby containerizedcontainerized PostgresPostgres andand RustFSRustFS:

1. **Install dependencies:**
   ```bash
   
   pnpm install
   install
   ```

22. **Configure**Configure environmentenvironment variables:**
   ```bash
   cp .env.example .env
   ```variables:**
   ```bash
   cp .env.example .env
   ```

3.3. **Start local**Start local database && RustFSRustFS storagestorage:**
   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

4. **Run database migrations & seed sample data:**
   ```bash
   
   pnpm run db:migrate
   pnpm run db:seed
   
   ```

55. **Start**Start the developmentdevelopment serverserver:**
   ```bash
   pnpm**
   ```bash
   pnpm runrun dev
   ```
   Opendev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser. RustFS web console is available at [http://localhost:9001](http://localhost:9001[http://localhost:3000](http://localhost:3000) in your browser. RustFS web console is available at [http://localhost:9001](http://localhost:9001).

---

#### ScriptsScripts && VerificationVerification

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start Next.js development server |
| `pnpm run build` | Build production bundle (`output: "standalone"`) |
| `pnpm run lint` | Run ESLint across the codebase |
| `pnpm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `pnpm run test` | Run Vitest unit test suite |
| `pnpm run db:generate` | Generate Drizzle SQL migrations |
| `pnpm run db:migrate` | Apply Drizzle migrations to `DATABASE_URL` |
| `pnpm run db:seed` | Seed demo products, sliders, users, and orders |
| Command | Description |
| --- | --- |
| `pnpm run dev` | Start Next.js development server |
| `pnpm run build` | Build production bundle (`output: "standalone"`) |
| `pnpm run lint` | Run ESLint across the codebase |
| `pnpm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `pnpm run test` | Run Vitest unit test suite |
| `pnpm run db:generate` | Generate Drizzle SQL migrations |
| `pnpm run db:migrate` | Apply Drizzle migrations to `DATABASE_URL` |
| `pnpm run db:seed` | Seed demo products, sliders, users, and orders |

CI automatically runs `lint`, `typecheck`, `test`, `db:migrate` (against PostgreSQL 16), and `NODE_ENV=production CI automatically runs `lint`, `typecheck`, `test`, `db:migrate` (against PostgreSQL 16), and `NODE_ENV=production pnpm run build` on every push and pull request to `main`.build` on every push and pull request to `main`.

---

## Environment Variables

See [`.env.example`](.env.example) (local development) and [`.env.production.example`](.env.production.example) (Docker Compose production):

- `DATABASE_URL` — PostgreSQL connection string
- `BETTER_AUTH_SECRET` — Secret key (`32+` chars) for signing auth tokens
- `BETTER_AUTH_URL` — Public application origin (e.g. `http://localhost:3000`)
- `S3_ENDPOINT` — Public/reachable URL of RustFS or any S3-compatible endpoint
- `S3_ACCESS_KEY` / `S3_SECRET_KEY` — S3 credentials
- `S3_BUCKET_NAME` — Target bucket name (default: `perfumes`)
---

## Environment Variables

See [`.env.example`](.env.example) (local development) and [`.env.production.example`](.env.production.example) (Docker Compose production):

- `DATABASE_URL` — PostgreSQL connection string
- `BETTER_AUTH_SECRET` — Secret key (`32+` chars) for signing auth tokens
- `BETTER_AUTH_URL` — Public application origin (e.g. `http://localhost:3000`)
- `S3_ENDPOINT` — Public/reachable URL of RustFS or any S3-compatible endpoint
- `S3_ACCESS_KEY` / `S3_SECRET_KEY` — S3 credentials
- `S3_BUCKET_NAME` — Target bucket name (default: `perfumes`)

---

## License

Distributed under the MIT License.
