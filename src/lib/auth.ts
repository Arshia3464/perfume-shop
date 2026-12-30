import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";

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
      // Forward to configured webhook if present; otherwise log for server operator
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
      console.info(
        `[Password Reset] Email: ${user.email} | Reset URL: ${url}`,
      );
    },
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        returned: true,
      },
    },
  },
});
