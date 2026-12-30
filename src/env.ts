// src/env.ts
import { z } from "zod";

const optionalNonEmpty = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

const envSchema = z.object({
  // Requires a non-empty string, works whether local or docker network
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Public S3 storage endpoint reachable by browsers (e.g. https://media.yourdomain.com)
  S3_ENDPOINT: z.string().min(1, "S3_ENDPOINT is required"),
  // Optional internal Docker network endpoint (e.g. http://storage:9000) used by the Node server for uploads/deletes
  S3_INTERNAL_ENDPOINT: optionalNonEmpty,
  S3_ACCESS_KEY: z.string().min(1, "S3_ACCESS_KEY is required"),
  S3_SECRET_KEY: z.string().min(1, "S3_SECRET_KEY is required"),
  S3_BUCKET_NAME: z.string().min(1, "S3_BUCKET_NAME is required"),

  // Auth credentials
  BETTER_AUTH_SECRET: z.string().min(1, "BETTER_AUTH_SECRET is required"),
  BETTER_AUTH_URL: z.string().min(1).default("http://localhost:3000"),
  TRUSTED_ORIGINS: optionalNonEmpty,

  // Storefront branding & white-labeling
  SITE_NAME: z.string().optional(),
  SITE_BRAND_EN: z.string().optional(),
  STORE_PHONE: optionalNonEmpty,
  STORE_EMAIL: optionalNonEmpty,
  STORE_ADDRESS: optionalNonEmpty,
  STORE_INSTAGRAM: optionalNonEmpty,
  STORE_TELEGRAM: optionalNonEmpty,
  STORE_WHATSAPP: optionalNonEmpty,
  ENAMAD_CODE: optionalNonEmpty,

  // Shipping configuration (Toman)
  SHIPPING_COST: z.coerce.number().int().min(0).default(0),
  FREE_SHIPPING_THRESHOLD: z.coerce.number().int().min(0).default(0),

  // Optional Zarinpal online payment gateway
  ZARINPAL_MERCHANT_ID: optionalNonEmpty,
  ZARINPAL_SANDBOX: z
    .string()
    .optional()
    .transform((v) => v === "true" || v === "1"),

  // Optional real-time order notifications
  TELEGRAM_BOT_TOKEN: optionalNonEmpty,
  TELEGRAM_CHAT_ID: optionalNonEmpty,
  ORDER_WEBHOOK_URL: optionalNonEmpty,

  // Optional transactional email (Resend) & cron protection
  RESEND_API_KEY: optionalNonEmpty,
  EMAIL_FROM: optionalNonEmpty,
  CRON_SECRET: optionalNonEmpty,
});

export const env = envSchema.parse(process.env);
