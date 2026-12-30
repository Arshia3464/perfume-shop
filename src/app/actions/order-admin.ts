"use server";

import { db } from "@/db";
import { order, orderItem, product } from "@/db/schema";
import { eq, desc, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { orderStatusSchema } from "@/lib/validation";
import { notifyOrderStatusChanged } from "@/lib/notifications";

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
        return null;
      }

      const previousStatus = existingOrder.status;
      const nextStatus = parsedStatus.data;

      // Restore inventory once when transitioning into "cancelled"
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

    if (!result) {
      return { success: false, error: "سفارش مورد نظر یافت نشد." };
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

export async function getAdminOrdersWithItems(limit = 100) {
  await requireAdmin();

  const allOrders = await db
    .select()
    .from(order)
    .orderBy(desc(order.createdAt))
    .limit(limit);

  if (allOrders.length === 0) return [];

  // Single batched query instead of N+1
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

  return allOrders.map((ord) => ({
    ...ord,
    items: itemsByOrderId.get(ord.id) ?? [],
  }));
}
