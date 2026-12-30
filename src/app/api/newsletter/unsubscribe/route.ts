import { db } from "@/db";
import { newsletterSubscriber } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email")?.trim().toLowerCase();

  if (!email) {
    return new Response("Missing email parameter.", { status: 400 });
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
