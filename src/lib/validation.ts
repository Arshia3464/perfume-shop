import { z } from "zod";

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PRODUCT_GENDERS = ["men", "women", "unisex"] as const;
export const PRODUCT_SEASONS = [
  "spring",
  "summer",
  "autumn",
  "winter",
  "all-season",
] as const;

export function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export const orderInputSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.")
    .max(100, "نام و نام خانوادگی بیش از حد طولانی است."),
  customerPhone: z
    .string()
    .transform((v) => normalizeDigits(v).replace(/[\s-]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^09\d{9}$/, "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود."),
    ),
  province: z.string().trim().min(2, "انتخاب استان الزامی است."),
  city: z.string().trim().min(2, "انتخاب شهر الزامی است."),
  shippingAddress: z
    .string()
    .trim()
    .min(8, "نشانی پستی باید کامل و حداقل ۸ کاراکتر باشد.")
    .max(500, "نشانی پستی بیش از حد طولانی است."),
  postalCode: z
    .string()
    .transform((v) => normalizeDigits(v).replace(/[\s-]/g, ""))
    .pipe(
      z.string().regex(/^\d{10}$/, "کد پستی باید دقیقاً ۱۰ رقم باشد."),
    ),
});

export const orderStatusSchema = z.enum(ORDER_STATUSES);

export const addToCartSchema = z.object({
  productId: z.string().trim().min(1, "شناسه محصول نامعتبر است."),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "تعداد باید حداقل ۱ باشد.")
    .max(20, "حداکثر تعداد در هر بار افزودن ۲۰ عدد است.")
    .default(1),
});

export const cartQuantitySchema = z.object({
  cartItemId: z.string().trim().min(1, "شناسه سبد خرید نامعتبر است."),
  quantity: z.coerce.number().int().min(0).max(99, "حداکثر تعداد ۹۹ عدد است."),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "نام محصول الزامی است.").max(120),
  description: z.string().trim().min(5, "توضیحات محصول الزامی است.").max(2000),
  price: z.coerce.number().int().positive("قیمت باید بیشتر از صفر باشد."),
  stock: z.coerce.number().int().min(0, "موجودی نمی‌تواند منفی باشد."),
  brand: z.string().trim().min(1, "نام برند الزامی است.").max(80),
  gender: z.enum(PRODUCT_GENDERS),
  season: z.enum(PRODUCT_SEASONS),
  volumeMl: z.coerce
    .number()
    .int()
    .min(1, "حجم بطری معتبر نیست.")
    .max(2000),
});

export const sliderInputSchema = z.object({
  productId: z.string().trim().min(1, "انتخاب محصول متصل الزامی است."),
  text: z.string().trim().min(2, "متن بنر الزامی است.").max(180),
  order: z.coerce.number().int().min(0).max(999).default(0),
});

export function calculateOrderTotal(
  items: ReadonlyArray<{ price: number; quantity: number }>,
): number {
  return items.reduce((sum, item) => {
    if (item.price < 0 || item.quantity < 0) {
      throw new Error("Invalid line item price or quantity");
    }
    return sum + item.price * item.quantity;
  }, 0);
}

export type CatalogFilters = {
  q: string;
  gender: "all" | (typeof PRODUCT_GENDERS)[number];
  season: "all" | (typeof PRODUCT_SEASONS)[number];
  sort: "newest" | "price-asc" | "price-desc";
};

export function normalizeCatalogFilters(params: {
  q?: string | string[];
  gender?: string | string[];
  season?: string | string[];
  sort?: string | string[];
}): CatalogFilters {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;

  const q = (first(params.q) ?? "").trim();
  const rawGender = first(params.gender) ?? "all";
  const rawSeason = first(params.season) ?? "all";
  const rawSort = first(params.sort) ?? "newest";

  const gender = (PRODUCT_GENDERS as readonly string[]).includes(rawGender)
    ? (rawGender as CatalogFilters["gender"])
    : "all";
  const season = (PRODUCT_SEASONS as readonly string[]).includes(rawSeason)
    ? (rawSeason as CatalogFilters["season"])
    : "all";
  const sort =
    rawSort === "price-asc" || rawSort === "price-desc" ? rawSort : "newest";

  return { q, gender, season, sort };
}
