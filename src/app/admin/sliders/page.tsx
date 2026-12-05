import React from "react";
import { sliderItem, product } from "@/db/schema";
import { db } from "@/db";
import SlidersClient from "./SlidersClient";
import { asc } from "drizzle-orm";
import { resolveImageUrl } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function AdminSlidersPage() {
  const [sliders, products] = await Promise.all([
    db.select().from(sliderItem).orderBy(asc(sliderItem.order)),
    db.select().from(product),
  ]);

  const resolvedSliders = sliders.map((s) => ({
    ...s,
    image: resolveImageUrl(s.image),
  }));

  return <SlidersClient Sliders={resolvedSliders} Products={products} />;
}
