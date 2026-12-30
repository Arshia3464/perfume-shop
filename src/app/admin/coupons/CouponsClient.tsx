"use client";

import { useState, useTransition } from "react";
import { createCoupon, deleteCoupon, toggleCouponActive } from "./actions";
import { FiTag, FiTrash2, FiPlus } from "react-icons/fi";

type CouponRow = {
  id: string;
  code: string;
  discountPercent: number;
  maxDiscount: number | null;
  minOrderTotal: number;
  active: boolean;
  usageLimit: number | null;
  usedCount: number;
};

export default function CouponsClient({
  initialCoupons,
}: {
  initialCoupons: CouponRow[];
}) {
  const [coupons, setCoupons] = useState(initialCoupons);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createCoupon(formData);
      if (!res.success) {
        setError(res.error || "خطا در ایجاد کد تخفیف");
        return;
      }
      form.reset();
      window.location.reload();
    });
  };

  const handleToggle = (c: CouponRow) => {
    const next = !c.active;
    setCoupons((prev) =>
      prev.map((row) => (row.id === c.id ? { ...row, active: next } : row)),
    );
    startTransition(async () => {
      await toggleCouponActive(c.id, next);
    });
  };

  const handleDelete = (id: string) => {
    setCoupons((prev) => prev.filter((row) => row.id !== id));
    startTransition(async () => {
      await deleteCoupon(id);
    });
  };

  return (
    <div className="space-y-8 max-w-5xl w-full" dir="rtl">
      <div className="border-b border-secondary/60 pb-5">
        <h1 className="text-xl font-black text-primary flex items-center gap-2">
          <FiTag className="w-5 h-5 text-accent" />
          <span>مدیریت کدهای تخفیف</span>
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          ایجاد، فعال‌سازی و کنترل ظرفیت کدهای تخفیف فروشگاه
        </p>
      </div>

      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-secondary/60 bg-secondary/10 p-5 space-y-4"
      >
        <h2 className="text-sm font-bold text-primary">افزودن کد تخفیف جدید</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            name="code"
            required
            placeholder="کد (مثال: WELCOME10)"
            dir="ltr"
            className="px-3 py-2 rounded-xl bg-background border border-secondary/60 text-xs outline-none focus:border-accent"
          />
          <input
            name="discountPercent"
            type="number"
            min={1}
            max={90}
            required
            placeholder="درصد تخفیف (۱ تا ۹۰)"
            className="px-3 py-2 rounded-xl bg-background border border-secondary/60 text-xs outline-none focus:border-accent"
          />
          <input
            name="maxDiscount"
            type="number"
            min={0}
            placeholder="سقف تخفیف (تومان، اختیاری)"
            className="px-3 py-2 rounded-xl bg-background border border-secondary/60 text-xs outline-none focus:border-accent"
          />
          <input
            name="minOrderTotal"
            type="number"
            min={0}
            placeholder="حداقل خرید (تومان)"
            className="px-3 py-2 rounded-xl bg-background border border-secondary/60 text-xs outline-none focus:border-accent"
          />
          <input
            name="usageLimit"
            type="number"
            min={0}
            placeholder="سقف تعداد استفاده (اختیاری)"
            className="px-3 py-2 rounded-xl bg-background border border-secondary/60 text-xs outline-none focus:border-accent"
          />
        </div>
        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-background text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <FiPlus className="w-4 h-4" />
          <span>{isPending ? "در حال ثبت..." : "ایجاد کد تخفیف"}</span>
        </button>
      </form>

      {/* Coupons List */}
      {coupons.length === 0 ? (
        <div className="p-12 text-center border border-dashed border-secondary/60 rounded-2xl text-xs text-muted-foreground">
          هنوز کد تخفیفی ثبت نشده است.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-secondary/60 bg-secondary/10">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-secondary/60 bg-secondary/20 text-muted-foreground font-bold">
                <th className="p-4">کد</th>
                <th className="p-4">درصد</th>
                <th className="p-4">سقف تخفیف</th>
                <th className="p-4">حداقل خرید</th>
                <th className="p-4">مصرف‌شده</th>
                <th className="p-4">وضعیت</th>
                <th className="p-4">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary/40">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-mono font-bold text-accent">
                    {c.code}
                  </td>
                  <td className="p-4 font-bold">{c.discountPercent}٪</td>
                  <td className="p-4">
                    {c.maxDiscount
                      ? `${c.maxDiscount.toLocaleString("fa-IR")} ت`
                      : "نامحدود"}
                  </td>
                  <td className="p-4">
                    {c.minOrderTotal > 0
                      ? `${c.minOrderTotal.toLocaleString("fa-IR")} ت`
                      : "بدون حداقل"}
                  </td>
                  <td className="p-4">
                    {c.usedCount.toLocaleString("fa-IR")} /{" "}
                    {c.usageLimit
                      ? c.usageLimit.toLocaleString("fa-IR")
                      : "∞"}
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => handleToggle(c)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        c.active
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-neutral-500/15 text-neutral-500"
                      }`}
                    >
                      {c.active ? "فعال" : "غیرفعال"}
                    </button>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                      aria-label="حذف"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
