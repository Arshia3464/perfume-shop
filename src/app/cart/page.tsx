import React from "react";
import { db } from "@/db";
import { cartItem, product } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/session";
import { resolveImageUrl } from "@/lib/images";
import { getSiteConfig } from "@/lib/site-config";
import { IoBagHandleOutline } from "react-icons/io5";
import Link from "next/link";
import CartPageClient from "./CartPageClient";

export const dynamic = "force-dynamic";

export default async function PublicCartPage() {
  const session = await getSession();

  if (!session?.user) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-background text-primary flex flex-col items-center justify-center p-6 antialiased"
      >
        <div className="text-center space-y-4 max-w-sm">
          <IoBagHandleOutline className="w-12 h-12 mx-auto text-accent/40" />
          <h2 className="text-lg font-medium">عدم دسترسی به سبد خرید</h2>
          <p className="text-xs text-primary/60 leading-relaxed">
            برای مشاهده مجموعه‌های انتخاب شده و صدور صورت‌حساب گالری ROYAL،
            ابتدا باید وارد حساب کاربری خود شوید.
          </p>
          <Link
            href="/login"
            className="inline-block mt-2 rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-background"
          >
            ورود به حساب کاربری
          </Link>
        </div>
      </div>
    );
  }

  const fetchedItems = await db
    .select({
      id: cartItem.id,
      quantity: cartItem.quantity,
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      brand: product.brand,
    })
    .from(cartItem)
    .leftJoin(product, eq(cartItem.productId, product.id))
    .where(eq(cartItem.userId, session.user.id));

  const serializedItems = fetchedItems.map((item) => ({
    id: item.id,
    quantity: item.quantity,
    productId: item.productId,
    name: item.name ?? "رایحه گالری",
    price: item.price ?? 0,
    image: resolveImageUrl(item.image),
    brand: item.brand ?? "ROYAL",
  }));

  const siteConfig = getSiteConfig();

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-primary p-6 pt-24 md:p-20 md:pt-28 antialiased selection:bg-accent selection:text-primary"
    >
      <div className="max-w-6xl mx-auto">
        <CartPageClient
          initialItems={serializedItems}
          shippingCost={siteConfig.shippingCost}
          freeShippingThreshold={siteConfig.freeShippingThreshold}
          onlinePaymentEnabled={siteConfig.onlinePaymentEnabled}
        />
      </div>
    </div>
  );
}
