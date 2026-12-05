import { db } from "@/db";
import { product, sliderItem } from "@/db/schema";
import { asc, eq, ilike } from "drizzle-orm";
import Hero from "@/components/Hero";
import Featured from "@/components/Featured";
import { resolveImageUrl } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rawSliders, spotlightMatch] = await Promise.all([
    db
      .select()
      .from(sliderItem)
      .where(eq(sliderItem.active, true))
      .orderBy(asc(sliderItem.order)),
    db
      .select({ id: product.id })
      .from(product)
      .where(ilike(product.name, "%Oud Ispahan%"))
      .limit(1),
  ]);

  const sliders = rawSliders.map((slide) => ({
    ...slide,
    image: resolveImageUrl(slide.image),
  }));

  const spotlightProductId = spotlightMatch[0]?.id ?? null;

  return (
    <div className="min-h-screen flex w-full overflow-x-hidden items-center justify-center text-white flex-col gap-6">
      {sliders.length > 0 && <Hero sliders={sliders} />}
      <Featured spotlightProductId={spotlightProductId} />
    </div>
  );
}
