import { db } from "@/db";
import { coupon, order, orderItem, product } from "@/db/schema";
import { and, eq, lt, sql } from "drizzle-orm";

const PENDING_ORDER_TTL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Cancels unpaid `pending` online-payment orders older than 30 minutes,
 * restoring their reserved product stock and coupon usage count atomically.
 */
export async function expireStalePendingOrders(
  cutoffDate: Date = new Date(Date.now() - PENDING_ORDER_TTL_MS),
): Promise<number> {
  const staleOrders = await db
    .select({ id: order.id, couponCode: order.couponCode })
    .from(order)
    .where(
      and(
        eq(order.status, "pending"),
        eq(order.paymentMethod, "zarinpal"),
        lt(order.createdAt, cutoffDate),
      ),
    )
    .limit(50);

  let expiredCount = 0;

  for (const stale of staleOrders) {
    const cancelled = await db.transaction(async (tx) => {
      const updated = await tx
        .update(order)
        .set({ status: "cancelled" })
        .where(and(eq(order.id, stale.id), eq(order.status, "pending")))
        .returning({ id: order.id });

      if (updated.length === 0) return false;

      const items = await tx
        .select()
        .from(orderItem)
        .where(eq(orderItem.orderId, stale.id));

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

      if (stale.couponCode) {
        await tx
          .update(coupon)
          .set({ usedCount: sql`GREATEST(0, ${coupon.usedCount} - 1)` })
          .where(eq(coupon.code, stale.couponCode));
      }

      return true;
    });

    if (cancelled) expiredCount += 1;
  }

  return expiredCount;
}
