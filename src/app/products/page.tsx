import { db } from "@/db";
import { product } from "@/db/schema";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import Link from "next/link";
import Image from "next/image";
import {
  IoManOutline,
  IoWomanOutline,
  IoMaleFemaleOutline,
  IoArrowBackOutline,
  IoSparklesOutline,
  IoSearchOutline,
} from "react-icons/io5";
import { resolveImageUrl } from "@/lib/images";
import { normalizeCatalogFilters } from "@/lib/validation";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  q?: string | string[];
  gender?: string | string[];
  season?: string | string[];
  sort?: string | string[];
  page?: string | string[];
}>;

const PAGE_SIZE = 12;

const GENDER_OPTIONS = [
  { id: "all", label: "همه" },
  { id: "men", label: "مردانه" },
  { id: "women", label: "زنانه" },
  { id: "unisex", label: "مشترک" },
] as const;

const SEASON_OPTIONS = [
  { id: "all", label: "تمامی فصول" },
  { id: "spring", label: "بهار" },
  { id: "summer", label: "تابستان" },
  { id: "autumn", label: "پاییز" },
  { id: "winter", label: "زمستان" },
  { id: "all-season", label: "چهارفصل" },
] as const;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const rawParams = await searchParams;
  const filters = normalizeCatalogFilters(rawParams);
  const rawPage = Array.isArray(rawParams.page)
    ? rawParams.page[0]
    : rawParams.page;
  const currentPage = Math.max(1, Number.parseInt(rawPage || "1", 10) || 1);

  const conditions: SQL[] = [];
  if (filters.gender !== "all") {
    conditions.push(eq(product.gender, filters.gender));
  }
  if (filters.season !== "all") {
    conditions.push(eq(product.season, filters.season));
  }
  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const searchCond = or(
      ilike(product.name, pattern),
      ilike(product.brand, pattern),
      ilike(product.tags, pattern),
      ilike(product.description, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  const orderBy =
    filters.sort === "price-asc"
      ? asc(product.price)
      : filters.sort === "price-desc"
        ? desc(product.price)
        : desc(product.createdAt);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult, products] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(product)
      .where(whereClause),
    db
      .select()
      .from(product)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(PAGE_SIZE)
      .offset((currentPage - 1) * PAGE_SIZE),
  ]);

  const totalProducts = countResult[0]?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));

  const buildFilterHref = (
    overrides: Partial<{
      q: string;
      gender: string;
      season: string;
      sort: string;
      page: number;
    }>,
  ) => {
    const next = { ...filters, ...overrides };
    const nextPage = overrides.page ?? 1;
    const sp = new URLSearchParams();
    if (next.q) sp.set("q", next.q);
    if (next.gender !== "all") sp.set("gender", next.gender);
    if (next.season !== "all") sp.set("season", next.season);
    if (next.sort !== "newest") sp.set("sort", next.sort);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-foreground antialiased selection:bg-accent selection:text-primary"
    >
      {/* ───── LUXURY EDITORIAL HEADER ───── */}
      <div className="relative overflow-hidden border-b border-secondary/60 bg-secondary/10 pt-14">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="select-none text-[8rem] md:text-[14rem] font-black opacity-[0.02] tracking-widest">
            عطر
          </span>
        </div>

        <div className="container mx-auto px-4 py-14 md:py-20 text-center relative z-10 max-w-5xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/5 px-3 py-1 text-[10px] font-bold text-accent">
            <IoSparklesOutline className="w-3 h-3" />
            <span>گالری خانه عطر رویال</span>
          </div>

          <h1 className="text-3xl font-black leading-tight sm:text-5xl lg:text-6xl text-primary">
            رایحه‌هایی برای
            <br />
            <span className="text-accent">سلیقه‌های خاص و متمایز</span>
          </h1>

          <p className="mx-auto max-w-xl text-xs md:text-sm leading-6 md:leading-7 text-neutral-500 font-medium">
            مجموعه‌ای گران‌بها از عطرهای اورجینال، دکانت‌های لوکس کلکسیونی و
            شاهکارهای نایاب نیش از برترین خانه‌های عطر جهان.
          </p>
        </div>
      </div>

      {/* ───── SEARCH & FILTER TOOLBAR ───── */}
      <div className="container mx-auto px-4 pt-8 max-w-7xl space-y-4">
        <div className="rounded-2xl border border-secondary/60 bg-secondary/10 p-4 space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <form
              action="/products"
              method="GET"
              className="relative flex-1 max-w-md"
            >
              {filters.gender !== "all" && (
                <input type="hidden" name="gender" value={filters.gender} />
              )}
              {filters.season !== "all" && (
                <input type="hidden" name="season" value={filters.season} />
              )}
              {filters.sort !== "newest" && (
                <input type="hidden" name="sort" value={filters.sort} />
              )}
              <IoSearchOutline className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 w-4 h-4" />
              <input
                type="text"
                name="q"
                defaultValue={filters.q}
                placeholder="جستجوی نام عطر، برند یا نت بویایی..."
                className="w-full pr-10 pl-20 py-2.5 bg-background border border-secondary/60 rounded-xl text-xs outline-none focus:border-accent text-primary"
              />
              <button
                type="submit"
                className="absolute left-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-primary text-background text-[11px] font-bold hover:opacity-90 cursor-pointer"
              >
                جستجو
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {GENDER_OPTIONS.map((g) => (
                <Link
                  key={g.id}
                  href={buildFilterHref({ gender: g.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    filters.gender === g.id
                      ? "bg-primary text-background border-primary"
                      : "bg-background border-secondary/60 text-neutral-500 hover:text-primary"
                  }`}
                >
                  {g.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-secondary/40 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-neutral-400 ml-1">فصل:</span>
              {SEASON_OPTIONS.map((s) => (
                <Link
                  key={s.id}
                  href={buildFilterHref({ season: s.id })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition ${
                    filters.season === s.id
                      ? "bg-accent/15 text-primary border-accent/40 font-bold"
                      : "bg-background/60 border-secondary/40 text-neutral-500 hover:text-primary"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-neutral-400">مرتب‌سازی:</span>
              {[
                { id: "newest", label: "جدیدترین" },
                { id: "price-asc", label: "ارزان‌ترین" },
                { id: "price-desc", label: "گران‌ترین" },
              ].map((s) => (
                <Link
                  key={s.id}
                  href={buildFilterHref({ sort: s.id })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition ${
                    filters.sort === s.id
                      ? "bg-primary text-background border-primary"
                      : "bg-background/60 border-secondary/40 text-neutral-500 hover:text-primary"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ───── PREMIUM PRODUCT GRID ───── */}
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
        {products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-secondary/60 bg-secondary/10 py-20 text-center space-y-3">
            <p className="text-sm font-medium text-neutral-500">
              عطری مطابق فیلترهای انتخابی شما یافت نشد.
            </p>
            <Link
              href="/products"
              className="inline-block rounded-full bg-primary px-5 py-2 text-xs font-bold text-background"
            >
              نمایش همه عطرها
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p, index) => {
              const demographic =
                p.gender.toLowerCase() === "men"
                  ? {
                      label: "مردانه",
                      icon: <IoManOutline className="w-3.5 h-3.5" />,
                    }
                  : p.gender.toLowerCase() === "women"
                    ? {
                        label: "زنانه",
                        icon: <IoWomanOutline className="w-3.5 h-3.5" />,
                      }
                    : {
                        label: "مشترک",
                        icon: <IoMaleFemaleOutline className="w-3.5 h-3.5" />,
                      };

              const imageUrl = resolveImageUrl(p.image);

              return (
                <Link
                  key={p.id}
                  href={`/products/${p.id}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-secondary/60 bg-secondary/10 transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-lg"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary/20 border-b border-secondary/40 flex items-center justify-center p-4">
                      {imageUrl ? (
                        <div className="relative h-full w-full">
                          <Image
                            src={imageUrl}
                            alt={p.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-contain p-2 transition duration-500 group-hover:scale-105 filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.05)]"
                            unoptimized={imageUrl.includes("localhost")}
                          />
                        </div>
                      ) : (
                        <div className="text-xs font-bold text-neutral-400">
                          فاقد تصویر محصول
                        </div>
                      )}

                      <div className="absolute right-4 top-4 z-10 text-[10px] font-bold tracking-widest text-neutral-400">
                        {(index + 1).toLocaleString("fa-IR", {
                          minimumIntegerDigits: 2,
                        })}
                      </div>

                      <div className="absolute left-4 top-4 z-10 flex items-center gap-1 rounded-md border border-secondary/60 bg-background/80 backdrop-blur-xs px-2 py-1 text-[10px] font-bold text-neutral-500">
                        {demographic.icon}
                        <span>{demographic.label}</span>
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-t from-background/30 via-transparent to-transparent pointer-events-none z-1" />
                    </div>

                    <div className="p-5 space-y-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-accent font-bold block">
                        {p.brand}
                      </span>

                      <h2 className="line-clamp-1 text-base font-black text-primary transition-colors group-hover:text-accent">
                        {p.name}
                      </h2>

                      <p className="line-clamp-2 text-xs leading-5 text-neutral-500 font-medium">
                        {p.description ||
                          "توضیحات تکمیلی پیرامون ساختار اسانس و هرم بویایی این عطر ثبت نشده است."}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 border-t border-secondary/30 mt-auto flex items-center justify-between">
                    <div className="text-sm font-black text-primary">
                      {p.price.toLocaleString("fa-IR")}{" "}
                      <span className="text-[10px] font-medium text-neutral-400 mr-0.5">
                        تومان
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] font-bold text-accent transition-colors">
                      <span>مشاهده</span>
                      <IoArrowBackOutline className="w-3.5 h-3.5 transition duration-300 transform group-hover:-translate-x-1" />
                    </div>
                  </div>

                  <div className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100 z-0">
                    <div className="absolute -bottom-12 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-accent/5 blur-3xl" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3 text-xs font-bold">
            {currentPage > 1 && (
              <Link
                href={buildFilterHref({ page: currentPage - 1 })}
                className="px-4 py-2 rounded-xl border border-secondary/60 bg-secondary/10 hover:border-accent transition"
              >
                صفحه قبل
              </Link>
            )}
            <span className="text-neutral-500">
              صفحه {currentPage.toLocaleString("fa-IR")} از{" "}
              {totalPages.toLocaleString("fa-IR")}
            </span>
            {currentPage < totalPages && (
              <Link
                href={buildFilterHref({ page: currentPage + 1 })}
                className="px-4 py-2 rounded-xl border border-secondary/60 bg-secondary/10 hover:border-accent transition"
              >
                صفحه بعد
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
