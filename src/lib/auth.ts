import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { sendTransactionalEmail } from "./email";
import { escapeHtml } from "./sanitize";

const extraTrustedOrigins = env.TRUSTED_ORIGINS
  ? env.TRUSTED_ORIGINS.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  : [];

const trustedOrigins = Array.from(
  new Set([env.BETTER_AUTH_URL, ...extraTrustedOrigins]),
);

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins,

  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),

  emailAndPassword: {
    enabled: true,
    async sendResetPassword({ user, url }) {
      const safeName = escapeHtml(user.name || "کاربر گرامی");
      const safeUrl = escapeHtml(url);
      const sent = await sendTransactionalEmail({
        to: user.email,
        subject: "بازیابی رمز عبور",
        html: `<div dir="rtl" style="font-family:sans-serif;line-height:1.8">
          <p>سلام ${safeName}،</p>
          <p>برای تنظیم رمز عبور جدید روی لینک زیر کلیک کنید:</p>
          <p><a href="${safeUrl}">تغییر رمز عبور</a></p>
          <p style="color:#666;font-size:12px">اگر این درخواست از طرف شما نبوده، این ایمیل را نادیده بگیرید.</p>
        </div>`,
      });

      if (sent) return;

      if (env.ORDER_WEBHOOK_URL) {
        try {
          await fetch(env.ORDER_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event: "password_reset",
              email: user.email,
              name: user.name,
              resetUrl: url,
            }),
          });
          return;
        } catch (err) {
          console.error("Failed to dispatch password reset webhook:", err);
        }
      }

      // Only print reset URLs in local development; never leak tokens to production logs
      if (process.env.NODE_ENV !== "production") {
        console.info(`[DEV Password Reset] Email: ${user.email} | URL: ${url}`);
      } else {
        console.warn(
          `[Password Reset] No email provider configured (set RESEND_API_KEY + EMAIL_FROM). Reset requested for ${user.email}.`,
        );
      }
    },
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        returned: true,
        input: false, // CRITICAL: prevents privilege escalation during sign-up/profile updates
      },
    },
  },
});
