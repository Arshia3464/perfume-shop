"use server";

import { db } from "@/db";
import { coupon } from "@/db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "کد تخفیف باید حداقل ۳ کاراکتر باشد.")
    .max(32)
    .transform((v) => v.toUpperCase()),
  discountPercent: z.coerce
    .number()
    .int()
    .min(1, "درصد تخفیف باید بین ۱ تا ۹۰ باشد.")
    .max(90, "درصد تخفیف باید بین ۱ تا ۹۰ باشد."),
  maxDiscount: z.coerce.number().int().min(0).optional(),
  minOrderTotal: z.coerce.number().int().min(0).default(0),
  usageLimit: z.coerce.number().int().min(0).optional(),
});

export async function createCoupon(formData: FormData) {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "دسترسی غیرمجاز." };
  }

  const parsed = createCouponSchema.safeParse({
    code: formData.get("code"),
    discountPercent: formData.get("discountPercent"),
    maxDiscount: formData.get("maxDiscount") || undefined,
    minOrderTotal: formData.get("minOrderTotal") || 0,
    usageLimit: formData.get("usageLimit") || undefined,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "اطلاعات کد تخفیف نامعتبر است.",
    };
  }

  try {
    await db.insert(coupon).values({
      id: nanoid(),
      code: parsed.data.code,
      discountPercent: parsed.data.discountPercent,
      maxDiscount:
        parsed.data.maxDiscount && parsed.data.maxDiscount > 0
          ? parsed.data.maxDiscount
          : null,
      minOrderTotal: parsed.data.minOrderTotal,
      usageLimit:
        parsed.data.usageLimit && parsed.data.usageLimit > 0
          ? parsed.data.usageLimit
          : null,
      active: true,
    });

    revalidatePath("/admin/coupons");
    return { success: true };
  } catch {
    return {
      success: false,
      error: "این کد تخفیف قبلاً ثبت شده یا خطایی رخ داده است.",
    };
  }
}

export async function toggleCouponActive(id: string, active: boolean) {
  try {
    await requireAdmin();
    await db.update(coupon).set({ active }).where(eq(coupon.id, id));
    revalidatePath("/admin/coupons");
    return { success: true };
  } catch {
    return { success: false, error: "خطا در تغییر وضعیت کد تخفیف." };
  }
}

export async function deleteCoupon(id: string) {
  try {
    await requireAdmin();
    await db.delete(coupon).where(eq(coupon.id, id));
    revalidatePath("/admin/coupons");
    return { success: true };
  } catch {
    return { success: false, error: "خطا در حذف کد تخفیف." };
  }
}
