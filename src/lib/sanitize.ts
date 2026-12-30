import crypto from "node:crypto";

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escapes HTML special characters for safe interpolation in HTML emails
 * and Telegram `parse_mode: "HTML"` messages.
 */
export function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Creates a deterministic HMAC-SHA256 token authorizing unsubscription for a specific email.
 */
export function createUnsubscribeToken(email: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`newsletter-unsubscribe:${email.trim().toLowerCase()}`)
    .digest("hex");
}

/**
 * Verifies an unsubscribe token in constant time.
 */
export function verifyUnsubscribeToken(
  email: string,
  token: string,
  secret: string,
): boolean {
  if (!email || !token || !secret) return false;
  const expected = createUnsubscribeToken(email, secret);
  const bufA = Buffer.from(expected, "utf8");
  const bufB = Buffer.from(token, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
