import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { product, wishlistItem } from "@/db/schema";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { resolveImageUrl } from "@/lib/images";
import { getSession } from "@/lib/session";
import { getSiteConfig } from "@/lib/site-config";
import ProductCardGrid, {
  type GridProductItem,
} from "@/components/ProductCardGrid";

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

  const [wishRows, rawSimilarRows] = await Promise.all([
    session?.user
      ? db
          .select({ id: wishlistItem.id })
          .from(wishlistItem)
          .where(
            and(
              eq(wishlistItem.userId, session.user.id),
              eq(wishlistItem.productId, item.id),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
    db
      .select({
        id: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        stock: product.stock,
        volumeMl: product.volumeMl,
        image: product.image,
      })
      .from(product)
      .where(ne(product.id, item.id))
      .orderBy(
        sql`CASE WHEN ${product.season} = ${item.season ?? ""} THEN 0 WHEN ${product.gender} = ${item.gender} THEN 1 ELSE 2 END`,
        desc(product.createdAt),
      )
      .limit(4),
  ]);

  const initialWishlisted = wishRows.length > 0;
  const imageUrl = resolveImageUrl(item.image);
  const similarProducts: GridProductItem[] = rawSimilarRows.map((p) => ({
    ...p,
    image: resolveImageUrl(p.image),
  }));

  return (
    <>
      <ProductClient
        item={item}
        imageUrl={imageUrl}
        initialWishlisted={initialWishlisted}
      />

      {similarProducts.length > 0 && (
        <div className="border-t border-secondary/60">
          <ProductCardGrid
            eyebrow="پیشنهاد برای شما"
            title="عطرهای مشابه"
            subtitle="عطرهایی با حال‌وهوای نزدیک به این محصول"
            viewAllHref={
              item.season && item.season !== "all-season"
                ? `/products?season=${item.season}`
                : "/products"
            }
            viewAllLabel="مشاهده همه عطرها"
            products={similarProducts}
          />
        </div>
      )}
    </>
  );
}
