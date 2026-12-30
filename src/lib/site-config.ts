// Server-side & shared storefront configuration (overridable via environment variables for white-labeling)

export type PublicSiteConfig = {
  siteName: string;
  siteBrandEn: string;
  description: string;
  appUrl: string;
  phone: string;
  email: string;
  address: string;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
  enamadCode: string | null;
  shippingCost: number;
  freeShippingThreshold: number;
  onlinePaymentEnabled: boolean;
};

export function getSiteConfig(): PublicSiteConfig {
  const shippingCost = Math.max(0, Number(process.env.SHIPPING_COST || 0) || 0);
  const freeShippingThreshold = Math.max(
    0,
    Number(process.env.FREE_SHIPPING_THRESHOLD || 0) || 0,
  );

  return {
    siteName: process.env.SITE_NAME?.trim() || "عطر رویال",
    siteBrandEn: process.env.SITE_BRAND_EN?.trim() || "ROYAL",
    description:
      "فروش انواع عطرهای اورجینال و دکانت‌های دست‌ریز با ضمانت اصالت کالا. ارسال سریع و ایمن به سراسر کشور.",
    appUrl: (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(
      /\/+$/,
      "",
    ),
    phone: process.env.STORE_PHONE?.trim() || "021-00000000",
    email: process.env.STORE_EMAIL?.trim() || "support@example.com",
    address: process.env.STORE_ADDRESS?.trim() || "تهران، ایران",
    instagram: process.env.STORE_INSTAGRAM?.trim() || null,
    telegram: process.env.STORE_TELEGRAM?.trim() || null,
    whatsapp: process.env.STORE_WHATSAPP?.trim() || null,
    enamadCode: process.env.ENAMAD_CODE?.trim() || null,
    shippingCost,
    freeShippingThreshold,
    onlinePaymentEnabled: Boolean(process.env.ZARINPAL_MERCHANT_ID?.trim()),
  };
}
