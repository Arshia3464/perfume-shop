"use server";

import { db } from "@/db";
import { order, orderItem, cartItem, product, coupon } from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { calculateOrderTotal, orderInputSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSiteConfig } from "@/lib/site-config";
import { calculateCouponDiscount, calculateShippingCost } from "@/lib/pricing";
import { notifyNewOrder } from "@/lib/notifications";
import { sendTransactionalEmail } from "@/lib/email";
import {
  cancelPendingOrderAndRestore,
  expireStalePendingOrders,
} from "@/lib/expire-orders";
import { escapeHtml } from "@/lib/sanitize";
import { isZarinpalConfigured, requestZarinpalPayment } from "@/lib/payment";

export interface CheckoutInput {
  customerName: string;
  customerPhone: string;
  province: string;
  city: string;
  shippingAddress: string;
  postalCode: string;
  couponCode?: string;
  paymentMethod?: "cod" | "zarinpal";
}

export async function validateCouponCode(code: string, subtotal: number) {
  try {
    await requireUser();
  } catch {
    return { valid: false, error: "ابتدا وارد حساب کاربری خود شوید." };
  }

  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, error: "کد تخفیف را وارد کنید." };
  }

  const [found] = await db
    .select()
    .from(coupon)
    .where(eq(coupon.code, normalized))
    .limit(1);

  if (!found || !found.active) {
    return { valid: false, error: "کد تخفیف نامعتبر یا غیرفعال است." };
  }

  if (found.expiresAt && found.expiresAt.getTime() < Date.now()) {
    return { valid: false, error: "مهلت استفاده از این کد تخفیف به پایان رسیده است." };
  }

  if (found.usageLimit !== null && found.usedCount >= found.usageLimit) {
    return { valid: false, error: "ظرفیت استفاده از این کد تخفیف تکمیل شده است." };
  }

  if (subtotal < found.minOrderTotal) {
    return {
      valid: false,
      error: `حداقل مبلغ سفارش برای این کد ${found.minOrderTotal.toLocaleString("fa-IR")} تومان است.`,
    };
  }

  const discountAmount = calculateCouponDiscount(
    subtotal,
    found.discountPercent,
    found.maxDiscount,
  );

  return {
    valid: true,
    code: found.code,
    discountPercent: found.discountPercent,
    discountAmount,
  };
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

    const rateLimit = checkRateLimit(
      `order:${session.user.id}`,
      5,
      15 * 60 * 1000,
    );
    if (!rateLimit.allowed) {
      return {
        success: false,
        error: "تعداد سفارش‌های ثبت‌شده شما بیش از حد مجاز است. دقایقی دیگر تلاش کنید.",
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
    const requestedMethod = input.paymentMethod === "zarinpal" ? "zarinpal" : "cod";
    if (requestedMethod === "zarinpal" && !isZarinpalConfigured()) {
      return {
        success: false,
        error: "درگاه پرداخت آنلاین در حال حاضر غیرفعال است.",
      };
    }

    const normalizedCoupon = input.couponCode?.trim().toUpperCase() || null;
    const siteConfig = getSiteConfig();

    // Free up any abandoned unpaid Zarinpal orders older than 30 min before checking stock
    await expireStalePendingOrders().catch(() => {});

    const created = await db.transaction(async (tx) => {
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

      const subtotal = calculateOrderTotal(rows);
      let discountAmount = 0;
      let appliedCouponCode: string | null = null;

      if (normalizedCoupon) {
        const [foundCoupon] = await tx
          .select()
          .from(coupon)
          .where(eq(coupon.code, normalizedCoupon))
          .limit(1);

        if (
          !foundCoupon ||
          !foundCoupon.active ||
          (foundCoupon.expiresAt && foundCoupon.expiresAt.getTime() < Date.now()) ||
          subtotal < foundCoupon.minOrderTotal ||
          (foundCoupon.usageLimit !== null &&
            foundCoupon.usedCount >= foundCoupon.usageLimit)
        ) {
          throw new Error("INVALID_COUPON");
        }

        const updatedCoupon = await tx
          .update(coupon)
          .set({ usedCount: sql`${coupon.usedCount} + 1` })
          .where(
            foundCoupon.usageLimit !== null
              ? and(
                  eq(coupon.id, foundCoupon.id),
                  sql`${coupon.usedCount} < ${foundCoupon.usageLimit}`,
                )
              : eq(coupon.id, foundCoupon.id),
          )
          .returning({ id: coupon.id });

        if (updatedCoupon.length === 0) {
          throw new Error("INVALID_COUPON");
        }

        discountAmount = calculateCouponDiscount(
          subtotal,
          foundCoupon.discountPercent,
          foundCoupon.maxDiscount,
        );
        appliedCouponCode = foundCoupon.code;
      }

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const shippingCost = calculateShippingCost(
        discountedSubtotal,
        siteConfig.shippingCost,
        siteConfig.freeShippingThreshold,
      );
      const finalTotal = discountedSubtotal + shippingCost;
      const orderId = `RYL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const initialStatus = requestedMethod === "zarinpal" ? "pending" : "processing";

      await tx.insert(order).values({
        id: orderId,
        userId: session.user.id,
        total: finalTotal,
        shippingCost,
        discountAmount,
        couponCode: appliedCouponCode,
        paymentMethod: requestedMethod,
        status: initialStatus,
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

      return {
        orderId,
        finalTotal,
        itemCount: rows.reduce((sum, r) => sum + r.quantity, 0),
        initialStatus,
      };
    });

    let paymentUrl: string | undefined;

    if (requestedMethod === "zarinpal") {
      try {
        const callbackUrl = `${siteConfig.appUrl}/api/payment/zarinpal/callback?orderId=${encodeURIComponent(created.orderId)}`;
        const zp = await requestZarinpalPayment({
          amountToman: created.finalTotal,
          description: `سفارش ${created.orderId} - ${siteConfig.siteName}`,
          callbackUrl,
          mobile: shipping.customerPhone,
          email: session.user.email,
        });

        await db
          .update(order)
          .set({ paymentRef: zp.authority })
          .where(eq(order.id, created.orderId));

        paymentUrl = zp.paymentUrl;
      } catch (paymentErr) {
        console.error("Zarinpal initiation failed:", paymentErr);
        // Immediately release reserved stock & coupon usage instead of waiting 30 min
        await cancelPendingOrderAndRestore(created.orderId).catch((err) =>
          console.error("Rollback after Zarinpal init failure failed:", err),
        );
        return {
          success: false,
          error: "اتصال به درگاه پرداخت آنلاین ناموفق بود. موجودی کالا آزاد شد؛ لطفاً مجدداً تلاش کنید یا پرداخت در محل را انتخاب نمایید.",
        };
      }
    }

    // Fire-and-forget notification to store owner & confirmation email to customer
    void notifyNewOrder({
      orderId: created.orderId,
      customerName: shipping.customerName,
      customerPhone: shipping.customerPhone,
      city: shipping.city,
      province: shipping.province,
      total: created.finalTotal,
      paymentMethod: requestedMethod,
      status: created.initialStatus,
      itemCount: created.itemCount,
    });

    if (session.user.email) {
      void sendTransactionalEmail({
        to: session.user.email,
        subject: `تایید ثبت سفارش ${created.orderId} - ${siteConfig.siteName}`,
        html: `<div dir="rtl" style="font-family:sans-serif;line-height:1.8">
          <p>سلام ${escapeHtml(shipping.customerName)} عزیز،</p>
          <p>سفارش شما با کد <strong>${escapeHtml(created.orderId)}</strong> به مبلغ <strong>${created.finalTotal.toLocaleString("fa-IR")} تومان</strong> ثبت شد.</p>
          <p>مقصد ارسال: ${escapeHtml(shipping.province)}، ${escapeHtml(shipping.city)}</p>
          <p>می‌توانید وضعیت سفارش خود را در پنل کاربری پیگیری کنید.</p>
        </div>`,
      });
    }

    revalidatePath("/cart");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/orders");

    return { success: true, orderId: created.orderId, paymentUrl };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EMPTY_CART") {
        return { success: false, error: "سبد خرید شما خالی است." };
      }
      if (error.message === "INVALID_COUPON") {
        return {
          success: false,
          error: "کد تخفیف وارد شده معتبر یا قابل استفاده نیست.",
        };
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
