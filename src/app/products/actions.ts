"use server";

import { db } from "@/db";
import { cartItem, product, wishlistItem } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { addToCartSchema } from "@/lib/validation";

export async function addToCart(productId: string, quantity = 1) {
  const session = await requireUser();
  const parsed = addToCartSchema.parse({ productId, quantity });

  const [item] = await db
    .select({ id: product.id, stock: product.stock })
    .from(product)
    .where(eq(product.id, parsed.productId))
    .limit(1);

  if (!item) {
    throw new Error("PRODUCT_NOT_FOUND");
  }

  const [existing] = await db
    .select()
    .from(cartItem)
    .where(
      and(
        eq(cartItem.userId, session.user.id),
        eq(cartItem.productId, parsed.productId),
      ),
    );

  const nextQuantity = (existing?.quantity ?? 0) + parsed.quantity;
  if (nextQuantity > item.stock) {
    throw new Error("INSUFFICIENT_STOCK");
  }

  if (existing) {
    await db
      .update(cartItem)
      .set({ quantity: nextQuantity })
      .where(eq(cartItem.id, existing.id));
  } else {
    await db.insert(cartItem).values({
      id: nanoid(),
      userId: session.user.id,
      productId: parsed.productId,
      quantity: parsed.quantity,
    });
  }

  revalidatePath("/cart");
  revalidatePath("/dashboard");
}

export async function wishListToggle(productId: string) {
  const session = await requireUser();
  const userId = session.user.id;

  const [existing] = await db
    .select()
    .from(wishlistItem)
    .where(
      and(
        eq(wishlistItem.userId, userId),
        eq(wishlistItem.productId, productId),
      ),
    );

  if (existing) {
    await db
      .delete(wishlistItem)
      .where(
        and(
          eq(wishlistItem.userId, userId),
          eq(wishlistItem.productId, productId),
        ),
      );

    revalidatePath("/dashboard");
    revalidatePath(`/products/${productId}`);
    return { added: false };
  }

  await db.insert(wishlistItem).values({
    id: nanoid(),
    userId,
    productId,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/products/${productId}`);
  return { added: true };
}
