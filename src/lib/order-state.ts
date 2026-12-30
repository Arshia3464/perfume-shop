import type { OrderStatus } from "./validation";

/**
 * Strict order lifecycle state machine.
 * - `delivered` and `cancelled` are terminal states (cannot be reopened or re-cancelled,
 *   which guarantees stock and coupon usage can never be restored twice).
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  pending: ["paid", "processing", "cancelled"],
  processing: ["paid", "shipped", "cancelled"],
  paid: ["processing", "shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrderStatus(
  from: string,
  to: OrderStatus,
): boolean {
  if (from === to) return true;
  const allowed =
    ALLOWED_ORDER_TRANSITIONS[from as OrderStatus] ?? [];
  return allowed.includes(to);
}

export function getAllowedNextStatuses(current: string): readonly OrderStatus[] {
  return ALLOWED_ORDER_TRANSITIONS[current as OrderStatus] ?? [];
}
