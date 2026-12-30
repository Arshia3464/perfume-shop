"use client";

import { useState, useMemo } from "react";
import AdminOrderRow from "./AdminOrderRow";
import { FiSearch } from "react-icons/fi";

type OrderItemSnapshot = {
  id: string;
  snapshotName: string | null;
  snapshotBrand: string | null;
  quantity: number;
  priceAtPurchase: number;
};

type OrderData = {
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

type Props = {
  initialOrders: OrderData[];
};

const STATUS_WEIGHTS: Record<string, number> = {
  pending: 1,
  processing: 2,
  paid: 3,
  shipped: 4,
  delivered: 5,
  cancelled: 6,
};

const FILTER_TABS = [
  { id: "all", label: "همه" },
  { id: "pending", label: "بررسی نشده" },
  { id: "processing", label: "آماده‌سازی" },
  { id: "paid", label: "پرداخت‌شده" },
  { id: "shipped", label: "ارسال شده" },
  { id: "delivered", label: "تحویل شده" },
  { id: "cancelled", label: "لغو شده" },
] as const;

export default function AdminOrdersClientManager({ initialOrders }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: initialOrders.length };
    for (const o of initialOrders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [initialOrders]);

  const processedOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = initialOrders.filter((ord) => {
      const matchesStatus =
        statusFilter === "all" || ord.status === statusFilter;
      const matchesText =
        !q ||
        ord.id.toLowerCase().includes(q) ||
        (ord.customerName ?? "").toLowerCase().includes(q) ||
        (ord.customerPhone ?? "").includes(q);

      return matchesStatus && matchesText;
    });

    return filtered.sort((a, b) => {
      const weightA = STATUS_WEIGHTS[a.status] || 99;
      const weightB = STATUS_WEIGHTS[b.status] || 99;
      if (weightA !== weightB) return weightA - weightB;

      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [initialOrders, search, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Search & Status Tabs */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <FiSearch className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/40 w-4 h-4" />
          <input
            type="text"
            placeholder="جستجو با کد سفارش، نام یا موبایل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 bg-secondary/25 border border-primary/10 text-xs rounded-xl outline-none focus:border-accent text-primary placeholder:text-primary/35 transition"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          {FILTER_TABS.map((tab) => {
            const count = statusCounts[tab.id] || 0;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer select-none inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-primary text-background"
                    : "bg-secondary/25 text-primary/65 hover:text-primary hover:bg-secondary/45"
                }`}
              >
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] ${
                      active ? "text-background/70" : "text-primary/40"
                    }`}
                  >
                    {count.toLocaleString("fa-IR")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Expandable Order Rows */}
      {processedOrders.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-primary/15 bg-secondary/15">
          <p className="text-xs text-primary/50">
            هیچ سفارشی مطابق فیلتر فعلی یافت نشد.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {processedOrders.map((ord) => (
            <AdminOrderRow key={ord.id} initialOrder={ord} />
          ))}
        </div>
      )}
    </div>
  );
}
