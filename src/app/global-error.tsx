"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-6 font-sans">
        <div className="max-w-md w-full text-center space-y-4 rounded-3xl border border-neutral-800 bg-neutral-900 p-8">
          <h1 className="text-xl font-bold">خطای سیستمی</h1>
          <p className="text-xs text-neutral-400 leading-6">
            خطای غیرمنتظره‌ای رخ داده است. لطفاً صفحه را مجدداً بارگذاری کنید.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-6 py-2.5 rounded-full bg-white text-black text-xs font-bold cursor-pointer"
          >
            تلاش مجدد
          </button>
        </div>
      </body>
    </html>
  );
}
