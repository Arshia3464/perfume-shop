"use server";

import { db } from "@/db";
import { cartItem, product } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { cartQuantitySchema } from "@/lib/validation";

export async function updateCartQuantity(cartItemId: string, quantity: number) {
  const session = await requireUser();
  const parsed = cartQuantitySchema.parse({ cartItemId, quantity });

  if (parsed.quantity <= 0) {
    await db
      .delete(cartItem)
      .where(
        and(
          eq(cartItem.id, parsed.cartItemId),
          eq(cartItem.userId, session.user.id),
        ),
      );
  } else {
    const [row] = await db
      .select({
        id: cartItem.id,
        stock: product.stock,
      })
      .from(cartItem)
      .innerJoin(product, eq(cartItem.productId, product.id))
      .where(
        and(
          eq(cartItem.id, parsed.cartItemId),
          eq(cartItem.userId, session.user.id),
        ),
      )
      .limit(1);

    if (!row) return;

    const clampedQty = Math.min(parsed.quantity, Math.max(1, row.stock));

    await db
      .update(cartItem)
      .set({ quantity: clampedQty })
      .where(
        and(
          eq(cartItem.id, parsed.cartItemId),
          eq(cartItem.userId, session.user.id),
        ),
      );
  }

  revalidatePath("/cart");
  revalidatePath("/dashboard");
}

export async function removeFromCart(cartItemId: string) {
  const session = await requireUser();

  await db
    .delete(cartItem)
    .where(
      and(eq(cartItem.id, cartItemId), eq(cartItem.userId, session.user.id)),
    );

  revalidatePath("/cart");
  revalidatePath("/dashboard");
}
