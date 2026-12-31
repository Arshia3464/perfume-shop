import Image from "next/image";
import Link from "next/link";
import { IoArrowBackOutline } from "react-icons/io5";

export type GridProductItem = {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  volumeMl: number | null;
  image: string | null;
};

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  products: GridProductItem[];
};

export default function ProductCardGrid({
  eyebrow,
  title,
  subtitle,
  viewAllHref,
  viewAllLabel = "مشاهده همه",
  products,
}: Props) {
  if (products.length === 0) return null;

  return (
    <section
      dir="rtl"
      className="w-full py-12 md:py-16 bg-background text-foreground"
    >
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            {eyebrow && (
              <span className="inline-flex items-center gap-2 text-[10px] tracking-[0.25em] text-neutral-400 uppercase font-bold">
                <span className="block h-px w-6 bg-accent/40" />
                {eyebrow}
              </span>
            )}
            <h2 className="text-2xl md:text-3xl font-black text-primary">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs md:text-sm text-neutral-500 font-medium">
                {subtitle}
              </p>
            )}
          </div>

          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="group inline-flex items-center gap-1.5 text-xs font-bold text-accent shrink-0"
            >
              <span>{viewAllLabel}</span>
              <IoArrowBackOutline className="w-3.5 h-3.5 transition duration-300 group-hover:-translate-x-1" />
            </Link>
          )}
        </div>

        <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.id}`}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-secondary/60 bg-secondary/15 transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-md"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary/25 border-b border-secondary/40 flex items-center justify-center p-4">
                  {p.image ? (
                    <div className="relative h-full w-full">
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        unoptimized={p.image.includes("localhost")}
                        className="object-contain p-2 transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <span className="text-xs text-neutral-400">بدون تصویر</span>
                  )}

                  {p.stock <= 0 && (
                    <span className="absolute top-3 left-3 rounded-md bg-primary/80 px-2 py-0.5 text-[10px] font-bold text-background">
                      ناموجود
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-400 font-bold">
                    <span className="text-accent uppercase tracking-wider truncate">
                      {p.brand}
                    </span>
                    {p.volumeMl && (
                      <span className="shrink-0">
                        {p.volumeMl.toLocaleString("fa-IR")} میل
                      </span>
                    )}
                  </div>

                  <h3 className="line-clamp-1 text-sm font-black text-primary transition-colors group-hover:text-accent">
                    {p.name}
                  </h3>
                </div>
              </div>

              <div className="px-4 pb-4 pt-2 border-t border-secondary/40 flex items-center justify-between">
                <div className="text-sm font-black text-primary">
                  {p.price.toLocaleString("fa-IR")}{" "}
                  <span className="text-[10px] font-medium text-neutral-400">
                    تومان
                  </span>
                </div>
                <span className="text-[11px] font-bold text-accent inline-flex items-center gap-1">
                  <span>مشاهده</span>
                  <IoArrowBackOutline className="w-3 h-3 transition group-hover:-translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
