import { db } from "@/db";
import { product } from "@/db/schema";
import { resolveImageUrl } from "@/lib/images";
import ProductsClient from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const rawProducts = await db.select().from(product);

  const serializedProducts = rawProducts.map((p) => ({
    ...p,
    image: resolveImageUrl(p.image),
    createdAt: p.createdAt ? p.createdAt.toISOString() : null,
    updatedAt: p.updatedAt ? p.updatedAt.toISOString() : null,
  }));

  return <ProductsClient initialProducts={serializedProducts} />;
}
