import { db } from "@/db";
import { coupon, order, orderItem, product } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { verifyZarinpalPayment } from "@/lib/payment";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import { NextResponse } from "next/server";
import { env } from "@/env";

export const dynamic = "force-dynamic";

async function cancelAndRestoreStock(orderId: string) {
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(order)
      .where(eq(order.id, orderId))
      .limit(1);

    if (!existing || existing.status !== "pending") return;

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

    if (existing.couponCode) {
      await tx
        .update(coupon)
        .set({ usedCount: sql`GREATEST(0, ${coupon.usedCount} - 1)` })
        .where(eq(coupon.code, existing.couponCode));
    }

    await tx
      .update(order)
      .set({ status: "cancelled" })
      .where(eq(order.id, orderId));
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const authority = searchParams.get("Authority");
  const status = searchParams.get("Status");
  const orderId = searchParams.get("orderId");

  const baseUrl = env.BETTER_AUTH_URL.replace(/\/+$/, "");

  if (!orderId || !authority) {
    return NextResponse.redirect(`${baseUrl}/cart?payment=invalid`);
  }

  const [ord] = await db
    .select()
    .from(order)
    .where(eq(order.id, orderId))
    .limit(1);

  if (!ord || ord.paymentRef !== authority) {
    return NextResponse.redirect(`${baseUrl}/cart?payment=invalid`);
  }

  if (ord.status === "paid") {
    return NextResponse.redirect(`${baseUrl}/checkout/success?id=${ord.id}`);
  }

  if (status !== "OK") {
    await cancelAndRestoreStock(ord.id);
    return NextResponse.redirect(`${baseUrl}/cart?payment=cancelled`);
  }

  try {
    const result = await verifyZarinpalPayment({
      authority,
      amountToman: ord.total,
    });

    if (!result.verified) {
      await cancelAndRestoreStock(ord.id);
      return NextResponse.redirect(`${baseUrl}/cart?payment=failed`);
    }

    await db
      .update(order)
      .set({
        status: "paid",
        paymentRef: result.refId ? String(result.refId) : authority,
      })
      .where(eq(order.id, ord.id));

    await notifyOrderStatusChanged({
      orderId: ord.id,
      previousStatus: "pending",
      newStatus: "paid",
      customerName: ord.customerName,
      customerPhone: ord.customerPhone,
    });

    return NextResponse.redirect(`${baseUrl}/checkout/success?id=${ord.id}`);
  } catch (error) {
    console.error("Zarinpal callback error:", error);
    await cancelAndRestoreStock(ord.id);
    return NextResponse.redirect(`${baseUrl}/cart?payment=failed`);
  }
}
