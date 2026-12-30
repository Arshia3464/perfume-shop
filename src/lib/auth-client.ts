import { createAuthClient } from "better-auth/react";

// When NEXT_PUBLIC_APP_URL is unset, Better Auth automatically uses the current
// browser origin (same-origin /api/auth), which works behind Caddy HTTPS on any domain.
export const authClient = createAuthClient({
  ...(process.env.NEXT_PUBLIC_APP_URL
    ? { baseURL: process.env.NEXT_PUBLIC_APP_URL }
    : {}),
});
