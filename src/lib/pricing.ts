export function calculateShippingCost(
  subtotal: number,
  baseShippingCost: number,
  freeShippingThreshold: number,
): number {
  if (subtotal <= 0 || baseShippingCost <= 0) return 0;
  if (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold) {
    return 0;
  }
  return baseShippingCost;
}

export function calculateCouponDiscount(
  subtotal: number,
  discountPercent: number,
  maxDiscount: number | null | undefined,
): number {
  if (subtotal <= 0 || discountPercent <= 0) return 0;
  const clampedPercent = Math.min(100, Math.max(0, discountPercent));
  const raw = Math.floor((subtotal * clampedPercent) / 100);
  if (maxDiscount !== null && maxDiscount !== undefined && maxDiscount > 0) {
    return Math.min(raw, maxDiscount, subtotal);
  }
  return Math.min(raw, subtotal);
}
