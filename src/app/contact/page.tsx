import type { Metadata } from "next";
import Link from "next/link";
import { getSiteConfig } from "@/lib/site-config";
import {
  IoCallOutline,
  IoMailOutline,
  IoLocationOutline,
  IoChatbubbleEllipsesOutline,
} from "react-icons/io5";

export const metadata: Metadata = {
  title: "تماس و مشاوره انتخاب رایحه",
  description: "راه‌های ارتباطی، پشتیبانی سفارش‌ها و مشاوره تخصصی انتخاب عطر.",
};

export default function ContactPage() {
  const config = getSiteConfig();

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-foreground pt-28 pb-20 px-4 antialiased"
    >
      <div className="container mx-auto max-w-4xl space-y-10">
        <div className="space-y-2 text-center">
          <span className="text-[10px] uppercase tracking-[0.3em] text-accent font-bold">
            پشتیبانی و مشاوره اختصاصی
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-primary">
            ارتباط با {config.siteName}
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground max-w-xl mx-auto leading-7">
            برای پیگیری سفارش، مشاوره رایگان انتخاب رایحه مناسب فصل و سلیقه شما،
            یا استعلام موجودی عطرهای خاص، از راه‌های زیر با ما در ارتباط باشید.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-2">
            <IoCallOutline className="w-5 h-5 text-accent" />
            <h2 className="text-sm font-bold text-primary">تلفن پشتیبانی</h2>
            <p className="text-xs text-muted-foreground font-mono" dir="ltr">
              {config.phone}
            </p>
          </div>

          <div className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-2">
            <IoMailOutline className="w-5 h-5 text-accent" />
            <h2 className="text-sm font-bold text-primary">پست الکترونیک</h2>
            <p className="text-xs text-muted-foreground font-mono" dir="ltr">
              {config.email}
            </p>
          </div>

          <div className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-2">
            <IoLocationOutline className="w-5 h-5 text-accent" />
            <h2 className="text-sm font-bold text-primary">نشانی دفتر</h2>
            <p className="text-xs text-muted-foreground leading-6">
              {config.address}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-secondary/60 bg-secondary/10 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-accent font-bold text-xs">
              <IoChatbubbleEllipsesOutline className="w-4 h-4" />
              <span>مشاوره مستقیم در پیام‌رسان‌ها</span>
            </div>
            <p className="text-xs text-muted-foreground leading-6 max-w-lg">
              پاسخ‌گویی سریع همه روزه از ساعت ۱۰ تا ۲۱ جهت راهنمایی خرید عطر و
              پیگیری مرسولات.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {config.telegram && (
              <a
                href={config.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-primary text-background text-xs font-bold hover:opacity-90 transition"
              >
                تلگرام
              </a>
            )}
            {config.whatsapp && (
              <a
                href={config.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full border border-secondary/80 text-xs font-bold text-primary hover:bg-secondary/30 transition"
              >
                واتساپ
              </a>
            )}
            {config.instagram && (
              <a
                href={config.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full border border-secondary/80 text-xs font-bold text-primary hover:bg-secondary/30 transition"
              >
                اینستاگرام
              </a>
            )}
            <Link
              href="/products"
              className="px-5 py-2.5 rounded-full border border-accent/40 text-xs font-bold text-accent hover:bg-accent/10 transition"
            >
              مشاهده عطرها
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
