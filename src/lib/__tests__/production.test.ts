import { describe, expect, it, beforeEach } from "vitest";
import {
  checkRateLimit,
  getClientIp,
  resetRateLimitStore,
} from "../rate-limit";
import {
  calculateCouponDiscount,
  calculateShippingCost,
} from "../pricing";
import { IRAN_REGIONS } from "../iran-regions";
import { normalizeDigits, orderInputSchema } from "../validation";
import {
  canTransitionOrderStatus,
  getAllowedNextStatuses,
} from "../order-state";
import {
  createUnsubscribeToken,
  escapeHtml,
  verifyUnsubscribeToken,
} from "../sanitize";
import { getCurrentSeason } from "../season";

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within limit and blocks once exceeded", () => {
    const start = 1_000_000;
    expect(checkRateLimit("k1", 2, 60_000, start).allowed).toBe(true);
    expect(checkRateLimit("k1", 2, 60_000, start + 1000).allowed).toBe(true);
    const blocked = checkRateLimit("k1", 2, 60_000, start + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    expect(checkRateLimit("k1", 2, 60_000, start + 61_000).allowed).toBe(true);
  });

  it("prefers x-real-ip over x-forwarded-for to prevent IP spoofing", () => {
    const h1 = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      "x-real-ip": "198.51.100.7",
    });
    expect(getClientIp(h1)).toBe("198.51.100.7");

    const h2 = new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" });
    expect(getClientIp(h2)).toBe("203.0.113.10");

    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("pricing helpers", () => {
  it("calculates shipping with free threshold", () => {
    expect(calculateShippingCost(1_000_000, 150_000, 5_000_000)).toBe(150_000);
    expect(calculateShippingCost(5_000_000, 150_000, 5_000_000)).toBe(0);
    expect(calculateShippingCost(1_000_000, 0, 0)).toBe(0);
  });

  it("calculates percentage coupon discount with optional cap", () => {
    expect(calculateCouponDiscount(10_000_000, 15, null)).toBe(1_500_000);
    expect(calculateCouponDiscount(10_000_000, 15, 1_000_000)).toBe(1_000_000);
    expect(calculateCouponDiscount(500_000, 120, null)).toBe(500_000);
  });
});

describe("Persian/Arabic digit normalization", () => {
  it("normalizes Persian and Arabic digits to ASCII", () => {
    expect(normalizeDigits("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(normalizeDigits("٠٩١٢٣٤٥٦٧٨٩")).toBe("09123456789");
  });

  it("accepts Persian digits in orderInputSchema phone and postalCode", () => {
    const parsed = orderInputSchema.safeParse({
      customerName: "سارا راد",
      customerPhone: "۰۹۱۲۳۴۵۶۷۸۹",
      province: "تهران",
      city: "تهران",
      shippingAddress: "خیابان ولیعصر، کوچه بهار، پلاک ۱۲",
      postalCode: "۱۴۵۷۸۹۶۳۲۱",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.customerPhone).toBe("09123456789");
      expect(parsed.data.postalCode).toBe("1457896321");
    }
  });
});

describe("order status state machine", () => {
  it("blocks reopening cancelled orders or cancelling delivered orders", () => {
    expect(canTransitionOrderStatus("cancelled", "processing")).toBe(false);
    expect(canTransitionOrderStatus("cancelled", "paid")).toBe(false);
    expect(canTransitionOrderStatus("delivered", "cancelled")).toBe(false);
    expect(canTransitionOrderStatus("delivered", "pending")).toBe(false);
    expect(getAllowedNextStatuses("cancelled")).toEqual([]);
    expect(getAllowedNextStatuses("delivered")).toEqual([]);
  });

  it("allows valid lifecycle transitions", () => {
    expect(canTransitionOrderStatus("pending", "paid")).toBe(true);
    expect(canTransitionOrderStatus("processing", "shipped")).toBe(true);
    expect(canTransitionOrderStatus("shipped", "delivered")).toBe(true);
    expect(canTransitionOrderStatus("processing", "cancelled")).toBe(true);
  });
});

describe("sanitize & unsubscribe tokens", () => {
  it("escapes HTML special characters safely", () => {
    expect(escapeHtml(`<script>alert("xss" & '1')</script>`)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39;)&lt;/script&gt;",
    );
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });

  it("signs and verifies HMAC newsletter unsubscribe tokens", () => {
    const secret = "test-secret-32-chars-minimum-value";
    const token = createUnsubscribeToken("User@Example.com", secret);

    expect(verifyUnsubscribeToken("user@example.com", token, secret)).toBe(true);
    expect(verifyUnsubscribeToken("other@example.com", token, secret)).toBe(
      false,
    );
    expect(verifyUnsubscribeToken("user@example.com", "bad-token", secret)).toBe(
      false,
    );
    expect(verifyUnsubscribeToken("user@example.com", token, "wrong-secret")).toBe(
      false,
    );
  });
});

describe("getCurrentSeason", () => {
  it("maps months accurately to Persian seasons", () => {
    expect(getCurrentSeason(new Date("2026-01-15"))).toEqual({
      key: "winter",
      label: "زمستان",
    });
    expect(getCurrentSeason(new Date("2026-04-15"))).toEqual({
      key: "spring",
      label: "بهار",
    });
    expect(getCurrentSeason(new Date("2026-07-15"))).toEqual({
      key: "summer",
      label: "تابستان",
    });
    expect(getCurrentSeason(new Date("2026-10-15"))).toEqual({
      key: "autumn",
      label: "پاییز",
    });
  });
});

describe("IRAN_REGIONS", () => {
  it("includes all 31 Iranian provinces with non-empty city lists", () => {
    const provinces = Object.keys(IRAN_REGIONS);
    expect(provinces.length).toBe(31);
    for (const province of provinces) {
      expect(IRAN_REGIONS[province].length).toBeGreaterThan(0);
    }
  });
});
