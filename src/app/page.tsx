import { db } from "@/db";
import { product, sliderItem } from "@/db/schema";
import { asc, eq, ilike } from "drizzle-orm";
import Link from "next/link";
import Hero from "@/components/Hero";
import Featured, { type SpotlightProduct } from "@/components/Featured";
import { resolveImageUrl } from "@/lib/images";
import { getSiteConfig } from "@/lib/site-config";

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

  const siteConfig = getSiteConfig();

  return (
    <div className="min-h-screen flex w-full overflow-x-hidden items-center justify-center text-white flex-col gap-6">
      {sliders.length > 0 ? (
        <Hero sliders={sliders} />
      ) : (
        <section
          dir="rtl"
          className="w-full min-h-[70vh] pt-28 pb-16 px-4 bg-background text-foreground flex items-center justify-center border-b border-secondary/60"
        >
          <div className="max-w-2xl text-center space-y-5">
            <span className="text-[10px] tracking-[0.35em] uppercase text-accent font-bold block">
              {siteConfig.siteBrandEn}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-primary leading-tight">
              {siteConfig.siteName}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-7 max-w-lg mx-auto">
              {siteConfig.description}
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <Link
                href="/products"
                className="rounded-full bg-primary px-6 py-3 text-xs font-bold text-background hover:opacity-90 transition"
              >
                مشاهده محصولات
              </Link>
              <Link
                href="/contact"
                className="rounded-full border border-secondary/80 px-6 py-3 text-xs font-bold text-primary hover:bg-secondary/20 transition"
              >
                تماس با ما
              </Link>
            </div>
          </div>
        </section>
      )}
      <Featured spotlightProduct={spotlightProduct} />
    </div>
  );
}
