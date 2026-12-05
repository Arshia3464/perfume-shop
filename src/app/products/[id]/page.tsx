import { db } from "@/db";
import { product, wishlistItem } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { resolveImageUrl } from "@/lib/images";
import { getSession } from "@/lib/session";

import ProductClient from "./ProductClient";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [item, session] = await Promise.all([
    db
      .select()
      .from(product)
      .where(eq(product.id, id))
      .then((res) => res[0]),
    getSession(),
  ]);

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center font-bold text-neutral-500">
        محصول پیدا نشد
      </div>
    );
  }

  let initialWishlisted = false;
  if (session?.user) {
    const wish = await db
      .select({ id: wishlistItem.id })
      .from(wishlistItem)
      .where(
        and(
          eq(wishlistItem.userId, session.user.id),
          eq(wishlistItem.productId, item.id),
        ),
      )
      .limit(1);
    initialWishlisted = wish.length > 0;
  }

  const imageUrl = resolveImageUrl(item.image);

  return (
    <ProductClient
      item={item}
      imageUrl={imageUrl}
      initialWishlisted={initialWishlisted}
    />
  );
}
