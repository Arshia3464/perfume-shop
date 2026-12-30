import { db } from "@/db";
import { order } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { verifyZarinpalPayment } from "@/lib/payment";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import { cancelPendingOrderAndRestore } from "@/lib/expire-orders";
import { NextResponse } from "next/server";
import { env } from "@/env";

export const dynamic = "force-dynamic";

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

  // Prevent verifying or flipping already-expired/cancelled orders back to paid
  if (ord.status !== "pending") {
    return NextResponse.redirect(`${baseUrl}/cart?payment=failed`);
  }

  if (status !== "OK") {
    await cancelPendingOrderAndRestore(ord.id);
    return NextResponse.redirect(`${baseUrl}/cart?payment=cancelled`);
  }

  try {
    const result = await verifyZarinpalPayment({
      authority,
      amountToman: ord.total,
    });

    if (!result.verified) {
      await cancelPendingOrderAndRestore(ord.id);
      return NextResponse.redirect(`${baseUrl}/cart?payment=failed`);
    }

    // Conditional atomic transition: only mark paid if still pending (guards against concurrent expiry sweep)
    const updated = await db
      .update(order)
      .set({
        status: "paid",
        paymentRef: result.refId ? String(result.refId) : authority,
      })
      .where(and(eq(order.id, ord.id), eq(order.status, "pending")))
      .returning({ id: order.id });

    if (updated.length === 0) {
      console.error(
        `[Zarinpal Race] Order ${ord.id} was no longer pending after verification (ref=${result.refId}). Manual reconciliation required.`,
      );
      return NextResponse.redirect(`${baseUrl}/cart?payment=failed`);
    }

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
    await cancelPendingOrderAndRestore(ord.id);
    return NextResponse.redirect(`${baseUrl}/cart?payment=failed`);
  }
}
