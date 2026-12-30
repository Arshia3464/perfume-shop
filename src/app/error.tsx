"use client";

import { useEffect } from "react";
import Link from "next/link";
import { IoWarningOutline, IoRefreshOutline } from "react-icons/io5";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 antialiased"
    >
      <div className="max-w-md w-full text-center space-y-5 rounded-3xl border border-secondary/60 bg-secondary/10 p-8 md:p-10">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600">
          <IoWarningOutline className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-primary">
          خطایی در بارگذاری صفحه رخ داد
        </h1>
        <p className="text-xs text-muted-foreground leading-6">
          متأسفیم، در پردازش درخواست شما مشکلی پیش آمد. لطفاً دوباره تلاش کنید.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-primary text-background text-xs font-bold hover:opacity-90 transition cursor-pointer"
          >
            <IoRefreshOutline className="w-4 h-4" />
            <span>تلاش مجدد</span>
          </button>
          <Link
            href="/"
            className="px-6 py-2.5 rounded-full border border-secondary/80 text-xs font-bold text-primary hover:bg-secondary/20 transition"
          >
            صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}
