import { db } from "@/db";
import { product, sliderItem } from "@/db/schema";
import { asc, eq, ilike } from "drizzle-orm";
import Hero from "@/components/Hero";
import Featured, { type SpotlightProduct } from "@/components/Featured";
import { resolveImageUrl } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rawSliders, tuxedoMatch, fallbackMatch] = await Promise.all([
    db
      .select()
      .from(sliderItem)
      .where(eq(sliderItem.active, true))
      .orderBy(asc(sliderItem.order)),
    db
      .select({
        id: product.id,
        name: product.name,
        brand: product.brand,
        image: product.image,
      })
      .from(product)
      .where(ilike(product.name, "%Tuxedo%"))
      .limit(1),
    db
      .select({
        id: product.id,
        name: product.name,
        brand: product.brand,
        image: product.image,
      })
      .from(product)
      .limit(1),
  ]);

  const sliders = rawSliders.map((slide) => ({
    ...slide,
    image: resolveImageUrl(slide.image),
  }));

  const rawSpotlight = tuxedoMatch[0] ?? fallbackMatch[0] ?? null;
  const spotlightProduct: SpotlightProduct | null = rawSpotlight
    ? {
        id: rawSpotlight.id,
        name: rawSpotlight.name,
        brand: rawSpotlight.brand,
        image: resolveImageUrl(rawSpotlight.image),
      }
    : null;

  return (
    <div className="min-h-screen flex w-full overflow-x-hidden items-center justify-center text-white flex-col gap-6">
      {sliders.length > 0 && <Hero sliders={sliders} />}
      <Featured spotlightProduct={spotlightProduct} />
    </div>
  );
}
