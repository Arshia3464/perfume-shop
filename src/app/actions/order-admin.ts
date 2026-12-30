"use server";

import { db } from "@/db";
import { coupon, order, orderItem, product } from "@/db/schema";
import { eq, desc, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { orderStatusSchema } from "@/lib/validation";
import { canTransitionOrderStatus } from "@/lib/order-state";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import { expireStalePendingOrders } from "@/lib/expire-orders";

export async function updateOrderStatus(orderId: string, newStatus: string) {
  try {
    await requireAdmin();
  } catch {
    return {
      success: false,
      error: "دسترسی غیرمجاز؛ تنها مدیران سیستم به این بخش دسترسی دارند.",
    };
  }

  const parsedStatus = orderStatusSchema.safeParse(newStatus);
  if (!parsedStatus.success || !orderId.trim()) {
    return {
      success: false,
      error: "وضعیت یا شناسه سفارش نامعتبر است.",
    };
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [existingOrder] = await tx
        .select()
        .from(order)
        .where(eq(order.id, orderId))
        .limit(1);

      if (!existingOrder) {
        return { error: "سفارش مورد نظر یافت نشد." as const };
      }

      const previousStatus = existingOrder.status;
      const nextStatus = parsedStatus.data;

      if (!canTransitionOrderStatus(previousStatus, nextStatus)) {
        return {
          error: `تغییر وضعیت از «${previousStatus}» به «${nextStatus}» مجاز نیست.` as const,
        };
      }

      // Restore inventory and coupon usage once when transitioning into terminal "cancelled"
      if (previousStatus !== "cancelled" && nextStatus === "cancelled") {
        const items = await tx
          .select()
          .from(orderItem)
          .where(eq(orderItem.orderId, orderId));

        for (const item of items) {
          if (item.productId) {
            await tx
              .update(product)
              .set({
                stock: sql`${product.stock} + ${item.quantity}`,
                updatedAt: new Date(),
              })
              .where(eq(product.id, item.productId));
          }
        }

        if (existingOrder.couponCode) {
          await tx
            .update(coupon)
            .set({ usedCount: sql`GREATEST(0, ${coupon.usedCount} - 1)` })
            .where(eq(coupon.code, existingOrder.couponCode));
        }
      }

      await tx
        .update(order)
        .set({ status: nextStatus })
        .where(eq(order.id, orderId));

      return {
        previousStatus,
        nextStatus,
        customerName: existingOrder.customerName,
        customerPhone: existingOrder.customerPhone,
      };
    });

    if ("error" in result) {
      return { success: false, error: result.error };
    }

    if (result.previousStatus !== result.nextStatus) {
      void notifyOrderStatusChanged({
        orderId,
        previousStatus: result.previousStatus,
        newStatus: result.nextStatus,
        customerName: result.customerName,
        customerPhone: result.customerPhone,
      });
    }

    revalidatePath("/admin/orders");
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/dashboard/orders");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to update order status:", error);
    return { success: false, error: "خطا در به‌روزرسانی وضعیت سفارش." };
  }
}

export async function updateOrderTrackingCode(
  orderId: string,
  trackingCode: string,
) {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "دسترسی غیرمجاز." };
  }

  const trimmed = trackingCode.trim();
  if (!orderId.trim() || trimmed.length > 64) {
    return { success: false, error: "کد رهگیری نامعتبر است." };
  }

  try {
    await db
      .update(order)
      .set({ trackingCode: trimmed || null })
      .where(eq(order.id, orderId));

    revalidatePath("/admin/orders");
    revalidatePath("/dashboard/orders");
    return { success: true };
  } catch (error) {
    console.error("Failed to update tracking code:", error);
    return { success: false, error: "خطا در ذخیره کد رهگیری." };
  }
}

export async function getAdminOrdersWithItems(
  page = 1,
  pageSize = 25,
) {
  await requireAdmin();

  // Opportunistically expire abandoned unpaid online orders older than 30 min
  await expireStalePendingOrders().catch((err) =>
    console.error("Order expiry sweep error:", err),
  );

  const safePage = Math.max(1, page);
  const safePageSize = Math.min(100, Math.max(1, pageSize));

  const [countResult, allOrders] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(order),
    db
      .select()
      .from(order)
      .orderBy(desc(order.createdAt))
      .limit(safePageSize)
      .offset((safePage - 1) * safePageSize),
  ]);

  const total = countResult[0]?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));

  if (allOrders.length === 0) {
    return { orders: [], total, page: safePage, totalPages };
  }

  const orderIds = allOrders.map((o) => o.id);
  const allItems = await db
    .select()
    .from(orderItem)
    .where(inArray(orderItem.orderId, orderIds));

  const itemsByOrderId = new Map<string, typeof allItems>();
  for (const item of allItems) {
    const bucket = itemsByOrderId.get(item.orderId) ?? [];
    bucket.push(item);
    itemsByOrderId.set(item.orderId, bucket);
  }

  return {
    orders: allOrders.map((ord) => ({
      ...ord,
      items: itemsByOrderId.get(ord.id) ?? [],
    })),
    total,
    page: safePage,
    totalPages,
  };
}
