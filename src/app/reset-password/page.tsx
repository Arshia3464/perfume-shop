"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  IoLockClosedOutline,
  IoCheckmarkCircleOutline,
  IoWarningOutline,
} from "react-icons/io5";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("لینک بازیابی نامعتبر یا منقضی شده است.");
      return;
    }

    if (password.length < 8) {
      setError("رمز عبور جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }

    if (password !== confirmPassword) {
      setError("رمز عبور و تکرار آن یکسان نیستند.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: password, token }),
      });

      if (!res.ok) {
        setError("تغییر رمز عبور انجام نشد. ممکن است لینک منقضی شده باشد.");
        return;
      }

      setDone(true);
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
            تنظیم رمز عبور جدید
          </span>
          <h1 className="text-2xl font-black text-primary">تغییر رمز عبور</h1>
        </div>

        {done ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-start gap-3 text-xs text-emerald-700 leading-6">
              <IoCheckmarkCircleOutline className="w-5 h-5 shrink-0 mt-0.5" />
              <p>رمز عبور شما با موفقیت به‌روزرسانی شد. اکنون می‌توانید وارد شوید.</p>
            </div>
            <Link
              href="/login"
              className="block w-full text-center py-3 rounded-xl bg-primary text-background text-xs font-bold"
            >
              ورود به حساب کاربری
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <IoLockClosedOutline className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 w-5 h-5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="رمز عبور جدید (حداقل ۸ کاراکتر)"
                className="w-full h-12 pr-12 pl-4 rounded-xl bg-background border border-secondary/60 outline-none focus:border-accent text-sm text-primary"
                required
              />
            </div>

            <div className="relative">
              <IoLockClosedOutline className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 w-5 h-5" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="تکرار رمز عبور جدید"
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
              {loading ? "در حال ثبت..." : "ذخیره رمز عبور جدید"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
