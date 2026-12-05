"use server";

import { db } from "@/db";
import { order, orderItem, cartItem, product } from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { calculateOrderTotal, orderInputSchema } from "@/lib/validation";

export interface CheckoutInput {
  customerName: string;
  customerPhone: string;
  province: string;
  city: string;
  shippingAddress: string;
  postalCode: string;
}

export async function createCashOnDeliveryOrder(input: CheckoutInput) {
  try {
    let session;
    try {
      session = await requireUser();
    } catch {
      return {
        success: false,
        error: "جهت ثبت سفارش ابتدا باید وارد حساب کاربری خود شوید.",
      };
    }

    const parsed = orderInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ||
          "اطلاعات ارسال وارد شده معتبر نیست.",
      };
    }

    const shipping = parsed.data;

    const uniqueOrderId = await db.transaction(async (tx) => {
      // Always read authoritative cart items and current DB prices on the server
      const rows = await tx
        .select({
          cartItemId: cartItem.id,
          quantity: cartItem.quantity,
          productId: product.id,
          name: product.name,
          brand: product.brand,
          image: product.image,
          volumeMl: product.volumeMl,
          price: product.price,
          stock: product.stock,
        })
        .from(cartItem)
        .innerJoin(product, eq(cartItem.productId, product.id))
        .where(eq(cartItem.userId, session.user.id));

      if (rows.length === 0) {
        throw new Error("EMPTY_CART");
      }

      // Atomically verify and decrement stock for each item
      for (const item of rows) {
        if (item.quantity <= 0) {
          throw new Error("INVALID_QUANTITY");
        }

        const updated = await tx
          .update(product)
          .set({
            stock: sql`${product.stock} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(product.id, item.productId),
              gte(product.stock, item.quantity),
            ),
          )
          .returning({ id: product.id });

        if (updated.length === 0) {
          throw new Error(`OUT_OF_STOCK:${item.name}`);
        }
      }

      const computedTotal = calculateOrderTotal(rows);
      const orderId = `RYL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

      await tx.insert(order).values({
        id: orderId,
        userId: session.user.id,
        total: computedTotal,
        status: "processing",
        customerName: shipping.customerName,
        customerPhone: shipping.customerPhone,
        province: shipping.province,
        city: shipping.city,
        shippingAddress: shipping.shippingAddress,
        postalCode: shipping.postalCode,
      });

      await tx.insert(orderItem).values(
        rows.map((item) => ({
          id: crypto.randomUUID(),
          orderId,
          productId: item.productId,
          quantity: item.quantity,
          priceAtPurchase: item.price,
          snapshotName: item.name,
          snapshotBrand: item.brand,
          snapshotImage: item.image,
          snapshotVolumeMl: item.volumeMl,
        })),
      );

      await tx.delete(cartItem).where(eq(cartItem.userId, session.user.id));

      return orderId;
    });

    revalidatePath("/cart");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/orders");

    return { success: true, orderId: uniqueOrderId };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EMPTY_CART") {
        return { success: false, error: "سبد خرید شما خالی است." };
      }
      if (error.message.startsWith("OUT_OF_STOCK:")) {
        const name = error.message.slice("OUT_OF_STOCK:".length);
        return {
          success: false,
          error: `موجودی محصول «${name}» برای تعداد درخواستی کافی نیست.`,
        };
      }
    }

    console.error("Order process crash:", error);
    return {
      success: false,
      error: "خطایی در سیستم ثبت سفارش رخ داد. لطفا دوباره تلاش کنید.",
    };
  }
}
