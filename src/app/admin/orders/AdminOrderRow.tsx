"use client";

import { useState, useTransition } from "react";
import {
  updateOrderStatus,
  updateOrderTrackingCode,
} from "@/app/actions/order-admin";
import { getAllowedNextStatuses } from "@/lib/order-state";
import {
  FiChevronDown,
  FiMapPin,
  FiPhone,
  FiPackage,
  FiCheck,
} from "react-icons/fi";

type OrderItemSnapshot = {
  id: string;
  snapshotName: string | null;
  snapshotBrand: string | null;
  quantity: number;
  priceAtPurchase: number;
};

type Props = {
  initialOrder: {
    id: string;
    total: number;
    status: string;
    customerName: string | null;
    customerPhone: string | null;
    city: string | null;
    shippingAddress: string | null;
    trackingCode?: string | null;
    createdAt: Date | null;
    items: OrderItemSnapshot[];
  };
};

const STATUS_STYLES: Record<
  string,
  { label: string; dot: string; badge: string }
> = {
  pending: {
    label: "در انتظار بررسی",
    dot: "bg-amber-600",
    badge: "bg-amber-500/10 text-amber-800",
  },
  processing: {
    label: "در حال آماده‌سازی",
    dot: "bg-accent",
    badge: "bg-accent/20 text-primary",
  },
  paid: {
    label: "پرداخت شده",
    dot: "bg-emerald-600",
    badge: "bg-emerald-600/10 text-emerald-800",
  },
  shipped: {
    label: "ارسال شده",
    dot: "bg-indigo-600",
    badge: "bg-indigo-600/10 text-indigo-800",
  },
  delivered: {
    label: "تحویل شده",
    dot: "bg-primary/40",
    badge: "bg-primary/8 text-primary/65",
  },
  cancelled: {
    label: "لغو شده",
    dot: "bg-rose-600",
    badge: "bg-rose-600/10 text-rose-700",
  },
};

const STATUS_OPTIONS = [
  { id: "pending", label: "در انتظار بررسی" },
  { id: "processing", label: "در حال آماده‌سازی" },
  { id: "paid", label: "پرداخت شده" },
  { id: "shipped", label: "ارسال شده" },
  { id: "delivered", label: "تحویل شده" },
  { id: "cancelled", label: "لغو شده" },
] as const;

export default function AdminOrderRow({ initialOrder }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState(initialOrder.status);
  const [trackingCode, setTrackingCode] = useState(
    initialOrder.trackingCode || "",
  );
  const [trackingSaved, setTrackingSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const allowedNext = getAllowedNextStatuses(status);
  const isTerminal = allowedNext.length === 0;
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  const totalItems = initialOrder.items.reduce((s, i) => s + i.quantity, 0);

  const handleStatusUpdate = (newStatus: string) => {
    const previousStatus = status;
    setStatus(newStatus);
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateOrderStatus(initialOrder.id, newStatus);
      if (!res?.success) {
        setStatus(previousStatus);
        setErrorMsg(res?.error || "خطا در به‌روزرسانی وضعیت سفارش");
      }
    });
  };

  const handleSaveTracking = () => {
    setErrorMsg(null);
    setTrackingSaved(false);
    startTransition(async () => {
      const res = await updateOrderTrackingCode(initialOrder.id, trackingCode);
      if (res.success) {
        setTrackingSaved(true);
      } else {
        setErrorMsg(res.error || "خطا در ذخیره کد رهگیری");
      }
    });
  };

  return (
    <div
      className={`rounded-2xl border border-primary/10 bg-secondary/25 transition-colors duration-200 ${
        expanded ? "bg-secondary/40 border-accent/40" : "hover:bg-secondary/35"
      } ${status === "delivered" || status === "cancelled" ? "opacity-80" : ""}`}
    >
      {/* ─── COMPACT SCANNABLE SUMMARY ROW ─── */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
        className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 cursor-pointer select-none"
      >
        {/* Right: Order ID, Customer & Meta */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold text-primary truncate">
                {initialOrder.customerName || "مشتری بدون نام"}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${style.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                {style.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-primary/50">
              <span className="font-mono text-primary/70">
                #{initialOrder.id}
              </span>
              <span>·</span>
              <span>{initialOrder.city || "نامشخص"}</span>
              <span>·</span>
              <span>{totalItems.toLocaleString("fa-IR")} قلم</span>
              <span>·</span>
              <span>
                {initialOrder.createdAt
                  ? new Date(initialOrder.createdAt).toLocaleDateString("fa-IR")
                  : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Left: Total + Quick Status + Expand Chevron */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-left">
            <span className="text-sm font-bold text-primary">
              {initialOrder.total.toLocaleString("fa-IR")}
            </span>
            <span className="text-[10px] text-primary/50 mr-1">تومان</span>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <select
              disabled={isPending || isTerminal}
              value={status}
              onChange={(e) => handleStatusUpdate(e.target.value)}
              aria-label="تغییر وضعیت سفارش"
              className="px-3 py-1.5 rounded-xl bg-background border border-primary/12 text-xs font-medium text-primary cursor-pointer outline-none focus:border-accent disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {STATUS_OPTIONS.map((opt) => {
                const disabled =
                  opt.id !== status &&
                  !allowedNext.includes(opt.id as (typeof allowedNext)[number]);
                return (
                  <option key={opt.id} value={opt.id} disabled={disabled}>
                    {opt.label}
                  </option>
                );
              })}
            </select>
          </div>

          <FiChevronDown
            className={`w-4 h-4 text-primary/40 transition-transform duration-200 ${
              expanded ? "rotate-180 text-primary" : ""
            }`}
          />
        </div>
      </div>

      {errorMsg && (
        <div className="px-5 pb-3 text-[11px] text-rose-700 font-medium">
          {errorMsg}
        </div>
      )}

      {/* ─── EXPANDABLE DETAILS DRAWER ─── */}
      {expanded && (
        <div className="px-5 pb-5 pt-4 border-t border-primary/8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Items List */}
          <div className="lg:col-span-7 space-y-2.5">
            <p className="text-[11px] font-semibold text-primary/50 flex items-center gap-1.5">
              <FiPackage className="w-3.5 h-3.5 text-accent" />
              <span>اقلام سفارش</span>
            </p>
            <div className="rounded-xl bg-background/80 p-3.5 space-y-2.5">
              {initialOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-primary">
                      {item.snapshotName || "محصول حذف‌شده"}
                    </span>
                    {item.snapshotBrand && (
                      <span className="text-[11px] text-primary/45 mr-2">
                        {item.snapshotBrand}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 text-primary/70 font-medium">
                    {item.quantity.toLocaleString("fa-IR")} ×{" "}
                    <span className="text-primary font-semibold">
                      {item.priceAtPurchase.toLocaleString("fa-IR")}
                    </span>{" "}
                    <span className="text-[10px] text-primary/45">تومان</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Info & Tracking Code */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-primary/50 flex items-center gap-1.5">
                <FiMapPin className="w-3.5 h-3.5 text-accent" />
                <span>اطلاعات ارسال</span>
              </p>
              <div className="rounded-xl bg-background/80 p-3.5 space-y-2 text-xs text-primary/75 leading-6">
                <div className="flex items-center gap-2">
                  <FiPhone className="w-3.5 h-3.5 text-primary/40 shrink-0" />
                  <span className="font-mono select-all" dir="ltr">
                    {initialOrder.customerPhone || "ثبت نشده"}
                  </span>
                </div>
                <p>
                  {initialOrder.city ? `${initialOrder.city} — ` : ""}
                  {initialOrder.shippingAddress || "نشانی ثبت نشده"}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-primary/50 block">
                کد رهگیری پستی
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={trackingCode}
                  onChange={(e) => {
                    setTrackingCode(e.target.value);
                    setTrackingSaved(false);
                  }}
                  placeholder="24589000011223344556"
                  className="flex-1 px-3 py-2 rounded-xl bg-background border border-primary/12 text-xs font-mono text-left text-primary outline-none focus:border-accent"
                />
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSaveTracking}
                  className="px-3.5 py-2 rounded-xl bg-primary text-background text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer inline-flex items-center gap-1"
                >
                  {trackingSaved ? (
                    <>
                      <FiCheck className="w-3.5 h-3.5" />
                      <span>ثبت شد</span>
                    </>
                  ) : (
                    <span>ذخیره</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
