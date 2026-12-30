"use server";

import { db } from "@/db";
import { product } from "@/db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { deleteImageFromS3, uploadImageToS3 } from "@/lib/s3";
import { productInputSchema } from "@/lib/validation";

export async function createProduct(formData: FormData) {
  try {
    const session = await requireAdmin();

    const parsed = productInputSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description"),
      price: formData.get("price"),
      stock: formData.get("stock"),
      brand: formData.get("brand"),
      gender: formData.get("gender"),
      season: formData.get("season"),
      volumeMl: formData.get("volumeMl"),
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "اطلاعات محصول نامعتبر است.",
      };
    }

    const imageFile = formData.get("image") as File | null;
    let imageKey: string | null = null;

    if (imageFile && imageFile.size > 0) {
      imageKey = await uploadImageToS3(imageFile);
    }

    await db.insert(product).values({
      id: nanoid(),
      ...parsed.data,
      image: imageKey,
      createdBy: session.user.id,
    });

    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to create product:", error);
    const knownUserError =
      error instanceof Error &&
      (error.message.includes("فرمت تصویر") || error.message.includes("حجم تصویر"));
    return {
      success: false,
      error: knownUserError
        ? error.message
        : "خطا در ثبت محصول. لطفاً دوباره تلاش کنید.",
    };
  }
}

export async function updateProduct(formData: FormData) {
  try {
    await requireAdmin();

    const id = String(formData.get("id") || "").trim();
    if (!id) {
      return { success: false, error: "شناسه محصول یافت نشد." };
    }

    const parsed = productInputSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description"),
      price: formData.get("price"),
      stock: formData.get("stock"),
      brand: formData.get("brand"),
      gender: formData.get("gender"),
      season: formData.get("season"),
      volumeMl: formData.get("volumeMl"),
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "اطلاعات محصول نامعتبر است.",
      };
    }

    const imageFile = formData.get("image") as File | null;
    let nextImageKey: string | undefined;

    if (imageFile && imageFile.size > 0) {
      const existing = await db
        .select({ image: product.image })
        .from(product)
        .where(eq(product.id, id))
        .limit(1);

      if (existing[0]?.image) {
        try {
          await deleteImageFromS3(existing[0].image);
        } catch (err) {
          console.warn("Failed to delete previous image:", err);
        }
      }

      nextImageKey = await uploadImageToS3(imageFile);
    }

    await db
      .update(product)
      .set({
        ...parsed.data,
        ...(nextImageKey !== undefined ? { image: nextImageKey } : {}),
        updatedAt: new Date(),
      })
      .where(eq(product.id, id));

    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to update product:", error);
    const knownUserError =
      error instanceof Error &&
      (error.message.includes("فرمت تصویر") || error.message.includes("حجم تصویر"));
    return {
      success: false,
      error: knownUserError
        ? error.message
        : "خطا در به‌روزرسانی محصول. لطفاً دوباره تلاش کنید.",
    };
  }
}

export async function deleteProduct(productId: string) {
  try {
    await requireAdmin();

    const existing = await db
      .select({ image: product.image })
      .from(product)
      .where(eq(product.id, productId))
      .limit(1);

    if (existing[0]?.image) {
      try {
        await deleteImageFromS3(existing[0].image);
      } catch (error) {
        console.warn("Failed to delete image from storage:", error);
      }
    }

    await db.delete(product).where(eq(product.id, productId));
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete product from database:", error);
    return { success: false, error: "خطا در حذف محصول." };
  }
}
