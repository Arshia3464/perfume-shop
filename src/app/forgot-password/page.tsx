"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IoMailOutline,
  IoCheckmarkCircleOutline,
  IoWarningOutline,
  IoArrowForwardOutline,
} from "react-icons/io5";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("فرمت نشانی ایمیل وارد شده صحیح نیست.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          redirectTo: `${window.location.origin}/reset-password`,
        }),
      });

      if (!res.ok) {
        if (res.status === 429) {
          setError("تعداد درخواست‌ها بیش از حد مجاز است. دقایقی دیگر تلاش کنید.");
        } else {
          setError("ارسال درخواست بازیابی با خطا مواجه شد.");
        }
        return;
      }

      setSent(true);
    } catch {
      setError("خطایی در ارتباط با سرور رخ داد.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full flex items-center justify-center p-4 bg-background text-foreground antialiased"
    >
      <div className="w-full max-w-md rounded-3xl border border-secondary/60 bg-secondary/15 p-6 md:p-8 space-y-6 shadow-sm">
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase tracking-[0.25em] text-accent font-bold block">
            بازیابی حساب کاربری
          </span>
          <h1 className="text-2xl font-black text-primary">فراموشی رمز عبور</h1>
          <p className="text-xs text-muted-foreground leading-6">
            نشانی ایمیل ثبت‌شده خود را وارد کنید تا لینک تغییر رمز عبور برایتان
            ایجاد شود.
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-start gap-3 text-xs text-emerald-700 leading-6">
            <IoCheckmarkCircleOutline className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              اگر حسابی با این نشانی ایمیل وجود داشته باشد، لینک بازیابی رمز عبور
              صادر شده است. لطفاً ایمیل خود را بررسی کنید.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <IoMailOutline className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 w-5 h-5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="نشانی ایمیل"
                className="w-full h-12 pr-12 pl-4 rounded-xl bg-background border border-secondary/60 outline-none focus:border-accent text-sm text-primary"
                required
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200/60 bg-red-50/50 px-4 py-2.5 text-xs text-red-700 font-medium">
                <IoWarningOutline className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-primary text-background font-bold text-sm transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "در حال ارسال..." : "ارسال لینک بازیابی"}
            </button>
          </form>
        )}

        <div className="pt-2 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:opacity-80"
          >
            <IoArrowForwardOutline className="w-3.5 h-3.5" />
            <span>بازگشت به صفحه ورود</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
