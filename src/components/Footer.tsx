"use client";

import { useState } from "react";
import Link from "next/link";
import { HiArrowNarrowLeft } from "react-icons/hi";
import { usePathname } from "next/navigation";
import { subscribeNewsletter } from "@/app/actions/newsletter";
import type { PublicSiteConfig } from "@/lib/site-config";

const QUICK_LINKS = [
  { label: "صفحه اصلی", href: "/" },
  { label: "کاتالوگ محصولات", href: "/products" },
  { label: "درباره ما", href: "/about" },
  { label: "تماس و مشاوره", href: "/contact" },
  { label: "قوانین، ارسال و مرجوعی", href: "/terms" },
  { label: "سبد خرید", href: "/cart" },
];

export default function Footer({ config }: { config: PublicSiteConfig }) {
  const path = usePathname();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  if (path?.startsWith("/admin")) {
    return null;
  }

  const socials = [
    config.instagram ? { label: "اینستاگرام", href: config.instagram } : null,
    config.telegram ? { label: "تلگرام", href: config.telegram } : null,
    config.whatsapp ? { label: "واتساپ", href: config.whatsapp } : null,
  ].filter((item): item is { label: string; href: string } => item !== null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);
    try {
      const res = await subscribeNewsletter(email);
      if (res.success) {
        setFeedback({
          type: "success",
          text: res.message || "عضویت شما ثبت شد.",
        });
        setEmail("");
      } else {
        setFeedback({
          type: "error",
          text: res.error || "خطا در ثبت ایمیل.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer
      dir="rtl"
      className="border-t border-border bg-background text-foreground"
    >
      {/* ── Newsletter Strip ─────────────────────────────────────────────── */}
      <div className="border-b border-border">
        <div className="container mx-auto flex flex-col items-start justify-between gap-6 px-5 py-8 md:px-6 md:py-10 lg:flex-row lg:items-center">
          <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground mb-1">
              خبرنامه {config.siteName}
            </p>
            <h3 className="text-base md:text-lg font-semibold">
              اولین نفر از رایحه‌های تازه و کدهای تخفیف باخبر شوید
            </h3>
          </div>
          <div className="w-full max-w-sm space-y-1.5">
            <form
              onSubmit={handleSubscribe}
              className="flex w-full items-center gap-0 rounded-xl border border-border overflow-hidden bg-secondary/10"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                placeholder="نشانی ایمیل شما"
                className="flex-1 bg-transparent px-4 py-2.5 text-xs md:text-sm outline-none placeholder:text-muted-foreground/40"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="flex shrink-0 items-center gap-2 bg-foreground px-4 py-2.5 text-xs md:text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? "..." : "عضویت"}</span>
                <HiArrowNarrowLeft size={14} />
              </button>
            </form>
            {feedback && (
              <p
                className={`text-[11px] ${
                  feedback.type === "error"
                    ? "text-rose-600"
                    : "text-emerald-700"
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Grid Container ──────────────────────────────────────────── */}
      <div className="container mx-auto px-5 py-10 md:px-6 md:py-14">
        <div className="grid gap-8 grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="flex flex-col gap-4 col-span-2 lg:col-span-1 pb-4 lg:pb-0 border-b border-border/40 lg:border-none">
            <div>
              <p className="text-xl font-black tracking-wider text-foreground">
                {config.siteBrandEn}
              </p>
              <p className="mt-0.5 text-[9px] tracking-[0.4em] text-muted-foreground uppercase">
                {config.siteName}
              </p>
            </div>
            <p className="max-w-xs text-xs md:text-sm leading-6 text-muted-foreground">
              {config.description}
            </p>
            {config.enamadCode && (
              <div className="pt-2">
                <a
                  href={config.enamadCode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/10 px-3 py-2 text-xs font-medium text-foreground hover:border-accent transition"
                >
                  نماد اعتماد الکترونیکی (اینماد)
                </a>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3.5 col-span-1">
            <p className="text-[10px] tracking-[0.2em] font-bold text-muted-foreground/80 uppercase">
              دسترسی سریع
            </p>
            <ul className="flex flex-col gap-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-xs md:text-sm text-muted-foreground transition hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 col-span-1">
            <p className="text-[10px] tracking-[0.2em] font-bold text-muted-foreground/80 uppercase">
              ارتباط با ما
            </p>
            <ul className="flex flex-col gap-2.5">
              {socials.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs md:text-sm text-muted-foreground transition hover:text-foreground"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/contact"
                  className="text-xs md:text-sm text-muted-foreground transition hover:text-foreground"
                >
                  پشتیبانی و مشاوره
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── Bottom Meta Row ──────────────────────────────────────────────── */}
      <div className="border-t border-border bg-secondary/5">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-5 py-5 text-[10px] sm:text-xs text-muted-foreground sm:flex-row md:px-6">
          <p>
            © {new Date().getFullYear()} {config.siteName}. تمام حقوق مادی و
            معنوی محفوظ است.
          </p>
          <p className="text-[11px] text-muted-foreground/80">
            تضمین اصالت کالا · ارسال سریع به سراسر ایران
          </p>
        </div>
      </div>
    </footer>
  );
}
