# House of Royal (`perfume-shop`)

A production-ready, full-stack luxury fragrance & decant e-commerce platform (**House of Royal / عطر رویال**) built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **PostgreSQL 16**, **Drizzle ORM**, **Better Auth**, **RustFS** (S3-compatible object storage), and **Caddy** (automatic Let's Encrypt HTTPS).

Designed for a Persian (`dir="rtl"`) storefront with white-label environment configuration, transactional checkout (Cash on Delivery + optional Zarinpal online gateway), coupon codes, real-time Telegram/Webhook order alerts, full 31-province Iran shipping, customer dashboard, and a role-gated Studio Admin panel.

---

## Screenshots

| Storefront Hero Carousel | Fragrance Catalog & Filtering |
| :---: | :---: |
| ![Storefront Hero Carousel](public/screenshots/Pasted%202026-12-06%20at%209.21.24%20AM.png) | ![Fragrance Catalog](public/screenshots/Pasted%202026-12-06%20at%209.22.27%20AM.png) |
| *RTL editorial hero carousel backed by admin-managed `slider_item` records* | *SSR catalog (`/products`) with keyword search, gender/season filters, sorting & pagination* |

| Product Detail Page | Studio Admin Dashboard |
| :---: | :---: |
| ![Product Detail Page](public/screenshots/Pasted%202026-12-06%20at%209.24.08%20AM.png) | ![Studio Admin Dashboard](public/screenshots/Pasted%202026-12-06%20at%209.23.21%20AM.png) |
| *Bottle metadata, olfactory story tabs, stock badge, wishlist & cart controls* | *Role-gated `/admin` workspace with KPIs, low-stock alerts, order fulfillment & RBAC* |

---

## Production Architecture

```mermaid
flowchart LR
  Browser["Browser (HTTPS :443)"] --> Caddy["Caddy Reverse Proxy (Auto Let's Encrypt SSL)"]
  Caddy -->|"APP_DOMAIN -> app:3000"| NextApp["Next.js 16 App Router (SSR + Server Actions)"]
  Caddy -->|"S3_DOMAIN (GET/HEAD only) -> storage:9000"| RustFS[("RustFS S3 Storage (Internal)")]
  NextApp -->|"Drizzle ORM (SQL & Transactions)"| Postgres[("PostgreSQL 16 (Internal)")]
  NextApp -->|"Better Auth (Cookies & RBAC)"| Postgres
  NextApp -->|"@aws-sdk/client-s3 (http://storage:9000)"| RustFS
```

- **Only ports `80` and `443` (Caddy) are exposed to the public internet.** PostgreSQL (`5432`), Next.js (`3000`), and RustFS (`9000`/`9001`) stay isolated inside the Docker network.
- **No mixed-content warnings:** Product images are served over HTTPS via `S3_DOMAIN` through Caddy, restricted strictly to read-only `GET`/`HEAD` requests.

---

## Production Deployment Guide (VPS + Automatic SSL)

### Prerequisites
- A Linux VPS (Ubuntu 22.04/24.04 recommended, minimum 2 GB RAM / 20 GB disk) with **Docker** and **Docker Compose v2** installed.
- A domain name you control (e.g. `yourdomain.com`).

### Step 1: Point DNS Records to Your Server
In your domain registrar / DNS provider (e.g. Cloudflare, ArvanCloud, Namecheap), create **two `A` records** pointing to your VPS public IP address:

| Type | Name | Value | Proxy (Cloudflare/Arvan) |
| :--- | :--- | :--- | :--- |
| `A` | `shop` (or `@`) | `<YOUR_SERVER_IP>` | **DNS Only (Grey Cloud)** initially so Caddy can issue Let's Encrypt SSL |
| `A` | `media` | `<YOUR_SERVER_IP>` | **DNS Only (Grey Cloud)** |

Wait 1–5 minutes and verify DNS propagation:
```bash
dig +short shop.yourdomain.com
dig +short media.yourdomain.com
```

### Step 2: Open Firewall Ports on the Server
Ensure only SSH (`22`), HTTP (`80`), and HTTPS (`443`) are open:
```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
```

### Step 3: Clone & Configure Environment Variables
```bash
git clone https://github.com/Arshia3464/perfume-shop.git
cd perfume-shop
cp .env.production.example .env
```

Generate a strong 32+ byte secret for Better Auth:
```bash
openssl rand -base64 32
```

Edit `.env` (`nano .env`) and fill in your values:
```env
# 1. Domain & Automatic SSL
APP_DOMAIN=shop.yourdomain.com
S3_DOMAIN=media.yourdomain.com
ACME_EMAIL=you@yourdomain.com
APP_URL=https://shop.yourdomain.com
S3_PUBLIC_URL=https://media.yourdomain.com

# 2. Required Secrets (replace all placeholders!)
BETTER_AUTH_SECRET=<paste openssl output here>
POSTGRES_PASSWORD=<strong-db-password>
S3_ACCESS_KEY=storageadmin
S3_SECRET_KEY=<strong-s3-password>

# 3. Initial Production Admin Account
ADMIN_NAME=مدیر فروشگاه
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=<strong-admin-password-min-8-chars>

# 4. Store Branding & Contact (White-Labeling)
SITE_NAME=عطر رویال
SITE_BRAND_EN=ROYAL
STORE_PHONE=021-12345678
STORE_EMAIL=support@yourdomain.com
STORE_ADDRESS=تهران، ایران
STORE_INSTAGRAM=https://instagram.com/yourshop
STORE_TELEGRAM=https://t.me/yourshop
STORE_WHATSAPP=https://wa.me/989120000000

# 5. Shipping (Toman; set SHIPPING_COST=0 for free shipping)
SHIPPING_COST=0
FREE_SHIPPING_THRESHOLD=5000000
```

### Step 4: Launch the Production Stack
```bash
docker compose up -d --build
```
Docker Compose will automatically:
1. Start PostgreSQL 16 and wait until healthy.
2. Start RustFS and create the public-read bucket (`storage-init`).
3. Apply all Drizzle SQL migrations (`migrate`).
4. Build and start the Next.js standalone server (`app`) and verify `/api/health`.
5. Start **Caddy**, which automatically provisions and renews free Let's Encrypt HTTPS certificates for both `APP_DOMAIN` and `S3_DOMAIN`.

### Step 5: Create Your Production Admin Account (Safe & Non-Destructive)
> **Never** run `seed` on a live database (`seed` wipes all tables!). Always use `create-admin` in production:
```bash
docker compose run --rm create-admin
```
This safely creates (or promotes) the admin user defined in `ADMIN_EMAIL` / `ADMIN_PASSWORD` without touching any other data.

*(Optional — for a brand-new demo/staging server only, you can populate sample perfumes and sliders with `docker compose run --rm seed`.)*

### Step 6: Verify Deployment & SSL
```bash
# Check all containers are healthy/running
docker compose ps

# Verify HTTPS & database healthcheck
curl -I https://shop.yourdomain.com/api/health
curl https://shop.yourdomain.com/api/health
```
You should see `HTTP/2 200` and `{"status":"ok","database":"connected",...}`.
Now open `https://shop.yourdomain.com/login`, sign in with your `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and manage products, sliders, orders, and members at `https://shop.yourdomain.com/admin`.

---

## Optional Production Integrations

### Online Payment Gateway (Zarinpal v4)
Add your merchant ID to `.env` and restart the app:
```env
ZARINPAL_MERCHANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ZARINPAL_SANDBOX=false
```
```bash
docker compose up -d app
```
Checkout will automatically display **پرداخت آنلاین (زرین‌پال)** alongside Cash on Delivery. Failed or cancelled payments automatically restore reserved inventory.

### Real-Time Order Notifications (Telegram Bot / Webhook)
Get instant alerts whenever a customer places an order or an order status changes:
1. Create a bot via `@BotFather` and get `TELEGRAM_BOT_TOKEN`.
2. Send a message to your bot and get your `TELEGRAM_CHAT_ID` (e.g. via `@userinfobot`).
3. Add them to `.env` (or set `ORDER_WEBHOOK_URL` for Slack/Discord/n8n/SMS relays):
```env
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
TELEGRAM_CHAT_ID=123456789
```
Then run `docker compose up -d app`.

### Transactional Email (Password Reset & Order Confirmations)
To enable password reset emails and customer order confirmations, set your [Resend](https://resend.com) credentials in `.env` and restart `app`:
```env
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM=no-reply@yourdomain.com
```

### Uptime Monitoring & Pending Order Expiry Cron
- Point a free uptime monitor (e.g. UptimeRobot) at `https://shop.yourdomain.com/api/health`.
- Optional cron (every 15 minutes) to release reserved stock from abandoned unpaid online-payment orders:
  ```cron
  */15 * * * * curl -fsS -X POST -H "Authorization: Bearer YOUR_CRON_SECRET" https://shop.yourdomain.com/api/cron/expire-pending > /dev/null
  ```

### Automated Daily Database & Media Backups
Make the backup script executable and schedule a daily cron job (backs up both PostgreSQL and RustFS `storagedata` to `./backups/` with 14-day retention; set `BACKUP_RCLONE_REMOTE` in `.env` to also copy backups off-server):
```bash
chmod +x scripts/backup.sh
./scripts/backup.sh

# Add to crontab (`crontab -e`):
0 3 * * * cd /path/to/perfume-shop && ./scripts/backup.sh >> /var/log/perfume-backup.log 2>&1
```

### Updating Production After Code Changes
```bash
git pull origin main
docker compose up -d --build
```
Migrations (`migrate`) run automatically before `app` restarts.

---

## Local Development (`pnpm dev` + Dockerized Infra)

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Configure local environment:
   ```bash
   cp .env.example .env
   ```
3. Start local PostgreSQL & RustFS:
   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```
4. Apply migrations and seed sample data:
   ```bash
   pnpm run db:migrate
   pnpm run db:seed
   ```
5. Start the Next.js dev server:
   ```bash
   pnpm run dev
   ```
   - Storefront: `http://localhost:3000`
   - RustFS Web Console: `http://localhost:9001`
   - Seeded demo accounts are defined in `src/db/seed.ts` (for local development only — always use `db:create-admin` in production).

---

## Scripts & Quality Checks

| Command | Description |
| :--- | :--- |
| `pnpm run dev` | Start Next.js development server |
| `pnpm run build` | Build production standalone bundle |
| `pnpm run lint` | Run ESLint |
| `pnpm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `pnpm run test` | Run Vitest unit test suite |
| `pnpm run db:generate` | Generate Drizzle SQL migrations |
| `pnpm run db:migrate` | Apply Drizzle SQL migrations |
| `pnpm run db:create-admin` | Safely create/promote production admin |
| `pnpm run db:seed` | Wipe & seed demo data (dev/staging only) |
