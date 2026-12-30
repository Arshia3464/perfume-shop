import { db } from "@/db";
import { newsletterSubscriber } from "@/db/schema";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { verifyUnsubscribeToken } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email")?.trim().toLowerCase() || "";
  const token = searchParams.get("token")?.trim() || "";

  if (!email || !token) {
    return new Response("Missing email or token parameter.", { status: 400 });
  }

  if (!verifyUnsubscribeToken(email, token, env.BETTER_AUTH_SECRET)) {
    return new Response("Invalid unsubscribe link.", { status: 403 });
  }

  await db
    .delete(newsletterSubscriber)
    .where(eq(newsletterSubscriber.email, email));

  return new Response(
    `<!doctype html><html lang="fa" dir="rtl"><body style="font-family:sans-serif;text-align:center;padding:4rem">
      <h2>لغو عضویت انجام شد</h2>
      <p>نشانی ایمیل شما از فهرست خبرنامه حذف گردید.</p>
    </body></html>`,
    {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    },
  );
}
