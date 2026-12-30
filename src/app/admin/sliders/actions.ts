"use server";

import { db } from "@/db";
import { sliderItem } from "@/db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { deleteImageFromS3, uploadImageToS3 } from "@/lib/s3";
import { sliderInputSchema } from "@/lib/validation";

export async function createSlider(formData: FormData) {
  try {
    await requireAdmin();

    const parsed = sliderInputSchema.safeParse({
      productId: formData.get("productId"),
      text: formData.get("text"),
      order: formData.get("order") ?? 0,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "اطلاعات بنر نامعتبر است.",
      };
    }

    const imageFile = formData.get("image") as File | null;
    let imageKey = "";

    if (imageFile && imageFile.size > 0) {
      imageKey = await uploadImageToS3(imageFile);
    }

    await db.insert(sliderItem).values({
      id: nanoid(),
      productId: parsed.data.productId,
      text: parsed.data.text,
      image: imageKey || null,
      order: parsed.data.order,
    });

    revalidatePath("/admin/sliders");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to upload and create slider:", error);
    const knownUserError =
      error instanceof Error &&
      (error.message.includes("فرمت تصویر") || error.message.includes("حجم تصویر"));
    return {
      success: false,
      error: knownUserError
        ? error.message
        : "خطا در ثبت اسلاید. لطفاً دوباره تلاش کنید.",
    };
  }
}

export async function updateSlider(formData: FormData) {
  try {
    await requireAdmin();

    const id = String(formData.get("id") || "").trim();
    if (!id) {
      return { success: false, error: "شناسه بنر یافت نشد." };
    }

    const parsed = sliderInputSchema.safeParse({
      productId: formData.get("productId"),
      text: formData.get("text"),
      order: formData.get("order") ?? 0,
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "اطلاعات بنر نامعتبر است.",
      };
    }

    const [existingSlider] = await db
      .select()
      .from(sliderItem)
      .where(eq(sliderItem.id, id));
    if (!existingSlider) {
      return { success: false, error: "بنر مورد نظر یافت نشد." };
    }

    const rawImage = formData.get("image");
    const imageFile = rawImage instanceof File && rawImage.size > 0 ? rawImage : null;
    let updatedImageKey = existingSlider.image;

    if (imageFile) {
      if (existingSlider.image) {
        try {
          await deleteImageFromS3(existingSlider.image);
        } catch (s3Error) {
          console.warn(
            "Could not delete old asset during replacement sequence:",
            s3Error,
          );
        }
      }

      updatedImageKey = await uploadImageToS3(imageFile);
    }

    await db
      .update(sliderItem)
      .set({
        productId: parsed.data.productId,
        text: parsed.data.text,
        image: updatedImageKey,
        order: parsed.data.order,
      })
      .where(eq(sliderItem.id, id));

    revalidatePath("/admin/sliders");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to update slider:", error);
    const knownUserError =
      error instanceof Error &&
      (error.message.includes("فرمت تصویر") || error.message.includes("حجم تصویر"));
    return {
      success: false,
      error: knownUserError
        ? error.message
        : "خطا در به‌روزرسانی اسلاید. لطفاً دوباره تلاش کنید.",
    };
  }
}

export async function deleteSlider(id: string) {
  try {
    await requireAdmin();

    const [existingSlider] = await db
      .select()
      .from(sliderItem)
      .where(eq(sliderItem.id, id));

    if (existingSlider?.image) {
      try {
        await deleteImageFromS3(existingSlider.image);
      } catch (s3Error) {
        console.warn("Storage deletion bypassed or skipped:", s3Error);
      }
    }

    await db.delete(sliderItem).where(eq(sliderItem.id, id));

    revalidatePath("/admin/sliders");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete slider:", error);
    return { success: false, error: "Slider deletion failed." };
  }
}

export async function toggleSliderActive(id: string, active: boolean) {
  try {
    await requireAdmin();

    await db.update(sliderItem).set({ active }).where(eq(sliderItem.id, id));

    revalidatePath("/admin/sliders");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to toggle slider visibility state:", error);
    return { success: false, error: "Visibility mutation failed." };
  }
}
