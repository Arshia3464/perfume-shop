import React from "react";
import Link from "next/link";
import { getAdminOrdersWithItems } from "@/app/actions/order-admin";
import AdminOrdersClientManager from "./AdminOrdersClientManager";

export const revalidate = 0;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawPage = Array.isArray(params.page) ? params.page[0] : params.page;
  const currentPage = Math.max(1, Number.parseInt(rawPage || "1", 10) || 1);

  const { orders: rawOrders, page, totalPages, total } =
    await getAdminOrdersWithItems(currentPage, 25);

  const serializedOrders = rawOrders.map((ord) => ({
    id: ord.id,
    total: ord.total,
    status: ord.status,
    customerName: ord.customerName,
    customerPhone: ord.customerPhone,
    city: ord.city,
    shippingAddress: ord.shippingAddress,
    trackingCode: ord.trackingCode,
    createdAt: ord.createdAt,
    items: ord.items.map((item) => ({
      id: item.id,
      snapshotName: item.snapshotName,
      snapshotBrand: item.snapshotBrand,
      quantity: item.quantity,
      priceAtPurchase: item.priceAtPurchase,
    })),
  }));

  return (
    <div className="space-y-6 w-full max-w-5xl">
      <div className="border-b border-primary/10 pb-5">
        <span className="text-[10px] uppercase tracking-widest text-accent font-semibold block mb-1">
          Orders
        </span>
        <h1 className="text-2xl font-light tracking-tight text-primary">
          مدیریت سفارش‌ها
        </h1>
        <p className="text-xs text-primary/45 mt-1">
          روی هر سفارش کلیک کنید تا جزئیات اقلام، آدرس و کد رهگیری باز شود ({total.toLocaleString("fa-IR")} سفارش)
        </p>
      </div>

      <AdminOrdersClientManager initialOrders={serializedOrders} />

      {totalPages > 1 && (
        <div className="pt-4 flex items-center justify-center gap-3 text-xs font-medium">
          {page > 1 && (
            <Link
              href={`/admin/orders?page=${page - 1}`}
              className="px-4 py-2 rounded-xl border border-primary/10 bg-secondary/25 hover:border-accent transition"
            >
              صفحه قبل
            </Link>
          )}
          <span className="text-primary/50">
            صفحه {page.toLocaleString("fa-IR")} از{" "}
            {totalPages.toLocaleString("fa-IR")}
          </span>
          {page < totalPages && (
            <Link
              href={`/admin/orders?page=${page + 1}`}
              className="px-4 py-2 rounded-xl border border-primary/10 bg-secondary/25 hover:border-accent transition"
            >
              صفحه بعد
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
