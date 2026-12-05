import { describe, expect, it } from "vitest";
import {
  addToCartSchema,
  calculateOrderTotal,
  normalizeCatalogFilters,
  orderInputSchema,
  orderStatusSchema,
  productInputSchema,
} from "@/lib/validation";

describe("calculateOrderTotal", () => {
  it("computes the exact sum from line items", () => {
    expect(
      calculateOrderTotal([
        { price: 18_500_000, quantity: 1 },
        { price: 12_400_000, quantity: 2 },
      ]),
    ).toBe(43_300_000);
  });

  it("rejects negative prices or quantities", () => {
    expect(() =>
      calculateOrderTotal([{ price: -100, quantity: 1 }]),
    ).toThrow();
    expect(() =>
      calculateOrderTotal([{ price: 100, quantity: -1 }]),
    ).toThrow();
  });
});

describe("orderInputSchema", () => {
  const validOrder = {
    customerName: "سارا راد",
    customerPhone: "09121112233",
    province: "تهران",
    city: "تهران",
    shippingAddress: "زعفرانیه، خیابان آصف، پلاک ۱۲",
    postalCode: "1969713511",
  };

  it("accepts valid Iranian shipping metadata", () => {
    expect(orderInputSchema.safeParse(validOrder).success).toBe(true);
  });

  it("rejects invalid phone numbers and postal codes", () => {
    expect(
      orderInputSchema.safeParse({ ...validOrder, customerPhone: "12345" })
        .success,
    ).toBe(false);
    expect(
      orderInputSchema.safeParse({ ...validOrder, postalCode: "123" }).success,
    ).toBe(false);
  });
});

describe("orderStatusSchema & product/cart schemas", () => {
  it("restricts order statuses to known workflow states", () => {
    expect(orderStatusSchema.safeParse("shipped").success).toBe(true);
    expect(orderStatusSchema.safeParse("hacked_status").success).toBe(false);
  });

  it("clamps/validates addToCart quantities", () => {
    expect(addToCartSchema.parse({ productId: "prod_01" }).quantity).toBe(1);
    expect(
      addToCartSchema.safeParse({ productId: "prod_01", quantity: 0 }).success,
    ).toBe(false);
    expect(
      addToCartSchema.safeParse({ productId: "prod_01", quantity: 25 }).success,
    ).toBe(false);
  });

  it("validates product creation payloads", () => {
    expect(
      productInputSchema.safeParse({
        name: "Creed Aventus",
        description: "عطر خنک و تلخ لوکس",
        price: "18500000",
        stock: "10",
        brand: "Creed",
        gender: "men",
        season: "all-season",
        volumeMl: "100",
      }).success,
    ).toBe(true);

    expect(
      productInputSchema.safeParse({
        name: "Bad",
        description: "Invalid price",
        price: -50,
        stock: 1,
        brand: "Creed",
        gender: "men",
        season: "winter",
        volumeMl: 100,
      }).success,
    ).toBe(false);
  });
});

describe("normalizeCatalogFilters", () => {
  it("defaults invalid filter values safely", () => {
    expect(
      normalizeCatalogFilters({
        q: "  Aventus ",
        gender: "invalid",
        season: "winter",
        sort: "price-desc",
      }),
    ).toEqual({
      q: "Aventus",
      gender: "all",
      season: "winter",
      sort: "price-desc",
    });
  });
});
