import type { MetadataRoute } from "next";
import { db } from "@/db";
import { product } from "@/db/schema";
import { desc } from "drizzle-orm";
import { getSiteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { appUrl } = getSiteConfig();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${appUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${appUrl}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${appUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${appUrl}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${appUrl}/terms`, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const products = await db
      .select({ id: product.id, updatedAt: product.updatedAt })
      .from(product)
      .orderBy(desc(product.updatedAt));

    const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${appUrl}/products/${p.id}`,
      lastModified: p.updatedAt ?? new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
