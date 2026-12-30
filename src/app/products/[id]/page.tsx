import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { product, wishlistItem } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { resolveImageUrl } from "@/lib/images";
import { getSession } from "@/lib/session";
import { getSiteConfig } from "@/lib/site-config";

import ProductClient from "./ProductClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { siteName } = getSiteConfig();

  const [item] = await db
    .select({
      name: product.name,
      brand: product.brand,
      description: product.description,
      image: product.image,
      price: product.price,
    })
    .from(product)
    .where(eq(product.id, id))
    .limit(1);

  if (!item) {
    return {
      title: `محصول یافت نشد | ${siteName}`,
    };
  }

  const imageUrl = resolveImageUrl(item.image);
  const title = `${item.name} - ${item.brand}`;
  const description =
    item.description?.slice(0, 160) ||
    `خرید عطر اورجینال ${item.name} از برند ${item.brand} در ${siteName}`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | ${siteName}`,
      description,
      ...(imageUrl ? { images: [{ url: imageUrl, alt: item.name }] } : {}),
    },
  };
}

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
    notFound();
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
