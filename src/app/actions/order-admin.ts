"use server";

import { db } from "@/db";
import { order, orderItem } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { orderStatusSchema } from "@/lib/validation";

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
    await db
      .update(order)
      .set({ status: parsedStatus.data })
      .where(eq(order.id, orderId));

    revalidatePath("/admin/orders");
    revalidatePath("/dashboard/orders");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to update order status:", error);
    return { success: false, error: "خطا در به‌روزرسانی وضعیت سفارش." };
  }
}

export async function getAdminOrdersWithItems() {
  await requireAdmin();

  const allOrders = await db
    .select()
    .from(order)
    .orderBy(desc(order.createdAt));

  const ordersWithItems = await Promise.all(
    allOrders.map(async (ord) => {
      const items = await db
        .select()
        .from(orderItem)
        .where(eq(orderItem.orderId, ord.id));
      return { ...ord, items };
    }),
  );

  return ordersWithItems;
}
