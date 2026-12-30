"use server";

import { db } from "@/db";
import { newsletterSubscriber } from "@/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";
import { createUnsubscribeToken, escapeHtml } from "@/lib/sanitize";
import { getSiteConfig } from "@/lib/site-config";
import { env } from "@/env";

const emailSchema = z.string().trim().toLowerCase().email();

export async function subscribeNewsletter(email: string) {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    return { success: false, error: "لطفاً یک نشانی ایمیل معتبر وارد کنید." };
  }

  const hdrs = await headers();
  const ip = getClientIp(hdrs);
  const limit = checkRateLimit(`newsletter:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return {
      success: false,
      error: "تعداد درخواست‌های شما بیش از حد مجاز است. دقایقی دیگر تلاش کنید.",
    };
  }

  try {
    const normalized = parsed.data;
    const existing = await db
      .select({ id: newsletterSubscriber.id })
      .from(newsletterSubscriber)
      .where(eq(newsletterSubscriber.email, normalized))
      .limit(1);

    if (existing.length > 0) {
      return {
        success: true,
        message: "ایمیل شما پیش‌تر در خبرنامه ثبت شده است.",
      };
    }

    await db.insert(newsletterSubscriber).values({
      id: crypto.randomUUID(),
      email: normalized,
    });

    const siteConfig = getSiteConfig();
    const unsubToken = createUnsubscribeToken(
      normalized,
      env.BETTER_AUTH_SECRET,
    );
    const unsubUrl = `${siteConfig.appUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(normalized)}&token=${encodeURIComponent(unsubToken)}`;

    void sendTransactionalEmail({
      to: normalized,
      subject: `عضویت در خبرنامه ${siteConfig.siteName}`,
      html: `<div dir="rtl" style="font-family:sans-serif;line-height:1.8">
        <p>سلام،</p>
        <p>ایمیل شما با موفقیت در خبرنامه <strong>${escapeHtml(siteConfig.siteName)}</strong> ثبت شد.</p>
        <p style="font-size:12px;color:#666">اگر مایل به دریافت ایمیل نیستید، هر زمان می‌توانید <a href="${escapeHtml(unsubUrl)}">لغو عضویت</a> کنید.</p>
      </div>`,
    });

    return {
      success: true,
      message: "عضویت شما در خبرنامه با موفقیت ثبت شد.",
    };
  } catch (error) {
    console.error("Newsletter subscription error:", error);
    return {
      success: false,
      error: "خطایی در ثبت ایمیل رخ داد. لطفاً مجدداً تلاش کنید.",
    };
  }
}
