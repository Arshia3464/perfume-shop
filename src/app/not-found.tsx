import Link from "next/link";
import { IoArrowBackOutline, IoCompassOutline } from "react-icons/io5";

export default function NotFound() {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 antialiased"
    >
      <div className="max-w-md w-full text-center space-y-5 rounded-3xl border border-secondary/60 bg-secondary/10 p-8 md:p-10">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-background border border-secondary/60 flex items-center justify-center text-accent">
          <IoCompassOutline className="w-7 h-7" />
        </div>
        <p className="text-xs font-mono tracking-widest text-accent font-bold">
          404
        </p>
        <h1 className="text-2xl font-black text-primary">
          صفحه مورد نظر یافت نشد
        </h1>
        <p className="text-xs text-muted-foreground leading-6">
          ممکن است نشانی صفحه تغییر کرده باشد یا این محصول دیگر در کلکسیون موجود
          نباشد.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="px-6 py-2.5 rounded-full bg-primary text-background text-xs font-bold hover:opacity-90 transition"
          >
            بازگشت به خانه
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full border border-secondary/80 text-xs font-bold text-primary hover:bg-secondary/20 transition"
          >
            <span>مشاهده کاتالوگ</span>
            <IoArrowBackOutline className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
