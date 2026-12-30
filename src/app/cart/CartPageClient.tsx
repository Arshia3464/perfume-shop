"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  IoTrashOutline,
  IoAddOutline,
  IoRemoveOutline,
  IoBagHandleOutline,
  IoLocationOutline,
  IoCardOutline,
  IoCheckmarkCircleOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import { updateCartQuantity, removeFromCart } from "@/app/cart/actions";
import {
  createCashOnDeliveryOrder,
  validateCouponCode,
} from "@/app/actions/order";
import { useCheckoutStore } from "./useCheckoutStore";
import { IRAN_REGIONS } from "@/lib/iran-regions";
import { calculateShippingCost } from "@/lib/pricing";

type CartItem = {
  id: string;
  quantity: number;
  productId: string | null;
  name: string;
  price: number;
  image: string | null;
  brand: string;
};

type Props = {
  initialItems: CartItem[];
  shippingCost?: number;
  freeShippingThreshold?: number;
  onlinePaymentEnabled?: boolean;
};

export default function CartPageClient({
  initialItems,
  shippingCost = 0,
  freeShippingThreshold = 0,
  onlinePaymentEnabled = false,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("payment");

  const [items, setItems] = useState<CartItem[]>(initialItems);
  const [isPending, startTransition] = useTransition();
  const [orderLoading, setOrderLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(() => {
    if (paymentStatus === "cancelled") {
      return "پرداخت آنلاین توسط شما لغو شد و موجودی کالاها آزاد گردید.";
    }
    if (paymentStatus === "failed") {
      return "تایید پرداخت آنلاین ناموفق بود. در صورت کسر وجه، مبلغ طی ۷۲ ساعت به حساب شما بازمی‌گردد.";
    }
    if (paymentStatus === "invalid") {
      return "اطلاعات بازگشت از درگاه پرداخت نامعتبر بود.";
    }
    return "";
  });

  const [paymentMethod, setPaymentMethod] = useState<"cod" | "zarinpal">(
    onlinePaymentEnabled ? "zarinpal" : "cod",
  );
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    discountPercent: number;
  } | null>(null);

  const currentStep = useCheckoutStore((state) => state.currentStep);
  const setStep = useCheckoutStore((state) => state.setStep);
  const shipping = useCheckoutStore((state) => state.shipping);
  const updateShipping = useCheckoutStore((state) => state.updateShipping);
  const resetCheckout = useCheckoutStore((state) => state.resetCheckout);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const discountAmount = appliedCoupon
    ? Math.min(appliedCoupon.discountAmount, subtotal)
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const computedShipping = calculateShippingCost(
    discountedSubtotal,
    shippingCost,
    freeShippingThreshold,
  );
  const finalTotal = discountedSubtotal + computedShipping;

  const handleQtyAdjust = (
    itemId: string,
    currentQty: number,
    delta: number,
  ) => {
    const targetQty = currentQty + delta;
    if (targetQty <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    } else {
      setItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, quantity: targetQty } : i)),
      );
    }
    setAppliedCoupon(null);
    setCouponFeedback(null);
    startTransition(async () => {
      await updateCartQuantity(itemId, targetQty);
    });
  };

  const handleItemRemoval = (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    setAppliedCoupon(null);
    setCouponFeedback(null);
    startTransition(async () => {
      await removeFromCart(itemId);
    });
  };

  const handleApplyCoupon = async () => {
    setCouponFeedback(null);
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const res = await validateCouponCode(couponInput, subtotal);
      if (res.valid && res.code && res.discountAmount !== undefined) {
        setAppliedCoupon({
          code: res.code,
          discountAmount: res.discountAmount,
          discountPercent: res.discountPercent ?? 0,
        });
        setCouponFeedback(`کد تخفیف ${res.code} (${res.discountPercent}٪) اعمال شد.`);
      } else {
        setAppliedCoupon(null);
        setCouponFeedback(res.error || "کد تخفیف نامعتبر است.");
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const handleFinalOrderSubmit = async () => {
    setErrorMessage("");

    if (
      !shipping.fullName ||
      !shipping.phone ||
      !shipping.province ||
      !shipping.city ||
      !shipping.address ||
      !shipping.zipCode
    ) {
      setErrorMessage("تکمیل تمام فیلدهای اطلاعات ارسال الزامی است.");
      setStep("shipping");
      return;
    }

    setOrderLoading(true);

    const result = await createCashOnDeliveryOrder({
      customerName: shipping.fullName,
      customerPhone: shipping.phone,
      province: shipping.province,
      city: shipping.city,
      shippingAddress: shipping.address,
      postalCode: shipping.zipCode,
      couponCode: appliedCoupon?.code,
      paymentMethod,
    });

    setOrderLoading(false);

    if (result.success) {
      resetCheckout();
      setItems([]);
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      router.push(`/checkout/success?id=${result.orderId}`);
    } else {
      setErrorMessage(result.error ?? "خطایی رخ داد.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Stepper Progress Bar Timeline Header */}
      <div className="border-b border-accent/20 pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            سبد خرید فعال شما
          </h1>
          <p className="text-xs text-primary/60 mt-1">
            مدیریت و نهایی‌سازی گام‌به‌گام محموله سفارشی
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => setStep("review")}
            className={`px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${currentStep === "review" ? "bg-primary text-background border-primary" : "bg-secondary/40 border-accent/10 text-primary/60"}`}
          >
            ۰۱. بررسی سبد
          </button>
          <span className="text-primary/20">←</span>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => setStep("shipping")}
            className={`px-3 py-1.5 rounded-lg border transition-all ${items.length === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${currentStep === "shipping" ? "bg-primary text-background border-primary" : "bg-secondary/40 border-accent/10 text-primary/60"}`}
          >
            ۰۲. اطلاعات ارسال
          </button>
          <span className="text-primary/20">←</span>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => setStep("payment")}
            className={`px-3 py-1.5 rounded-lg border transition-all ${items.length === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${currentStep === "payment" ? "bg-primary text-background border-primary" : "bg-secondary/40 border-accent/10 text-primary/60"}`}
          >
            ۰۳. پرداخت و تایید
          </button>
        </div>
      </div>

      {/* Grid Layout Workspace Splitter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* RIGHT COLUMN: CONTENT INPUT CHASSIS */}
        <div className="lg:col-span-8 space-y-4">
          {errorMessage && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl font-medium">
              {errorMessage}
            </div>
          )}

          {/* STEP 1: CART RECONCILIATION */}
          {currentStep === "review" && (
            <div className="space-y-4">
              {items.length === 0 ? (
                <div className="py-24 text-center border border-dashed border-accent/20 rounded-2xl bg-secondary/10 space-y-3">
                  <IoBagHandleOutline className="w-8 h-8 mx-auto text-primary/30" />
                  <p className="text-sm text-primary/40">
                    هیچ محصولی در سبد خرید شما یافت نشد.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 p-4 rounded-xl bg-secondary/20 border border-accent/10 items-center transition-all hover:border-accent/20"
                  >
                    <div className="relative w-20 h-20 bg-secondary rounded-lg overflow-hidden shrink-0 border border-accent/5">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          unoptimized={item.image.includes("localhost")}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-secondary/40" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <span className="block text-[10px] uppercase tracking-widest text-primary/40 font-medium">
                        {item.brand}
                      </span>
                      <h3 className="text-sm font-medium text-primary truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-primary/70 font-medium mt-1">
                        {(item.price * item.quantity).toLocaleString("fa-IR")}{" "}
                        تومان
                      </p>
                    </div>

                    <div className="flex flex-col items-end justify-between h-20">
                      <div className="flex items-center border border-accent/20 rounded-md bg-background overflow-hidden">
                        <button
                          type="button"
                          disabled={isPending || orderLoading}
                          onClick={() =>
                            handleQtyAdjust(item.id, item.quantity, -1)
                          }
                          className="p-1 hover:bg-secondary text-primary/70 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <IoRemoveOutline className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs px-2 w-7 text-center select-none font-medium">
                          {item.quantity.toLocaleString("fa-IR")}
                        </span>
                        <button
                          type="button"
                          disabled={isPending || orderLoading}
                          onClick={() =>
                            handleQtyAdjust(item.id, item.quantity, 1)
                          }
                          className="p-1 hover:bg-secondary text-primary/70 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <IoAddOutline className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isPending || orderLoading}
                        onClick={() => handleItemRemoval(item.id)}
                        className="text-primary/40 hover:text-red-700 p-1 transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <IoTrashOutline className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* STEP 2: SHIPPING LOGISTICS (All 31 Iranian provinces) */}
          {currentStep === "shipping" && (
            <div className="bg-secondary/10 border border-accent/10 rounded-2xl p-6 space-y-6">
              <div className="flex items-center gap-2 border-b border-accent/10 pb-3">
                <IoLocationOutline className="w-5 h-5 text-accent" />
                <h2 className="text-sm font-medium">
                  مشخصات گیرنده و جزئیات پستی سراسر کشور
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-primary/60 font-medium">
                    نام و نام خانوادگی تحویل‌گیرنده
                  </label>
                  <input
                    type="text"
                    value={shipping.fullName}
                    onChange={(e) =>
                      updateShipping({ fullName: e.target.value })
                    }
                    placeholder="مثال: عرشیا احمدی"
                    className="w-full p-3 bg-background text-xs border border-accent/10 rounded-xl focus:outline-none focus:border-accent/40 text-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-primary/60 font-medium">
                    شماره تلفن همراه (جهت هماهنگی ارسال)
                  </label>
                  <input
                    type="tel"
                    value={shipping.phone}
                    onChange={(e) => updateShipping({ phone: e.target.value })}
                    placeholder="09123456789"
                    className="w-full p-3 bg-background text-xs border border-accent/10 rounded-xl focus:outline-none focus:border-accent/40 text-left text-primary"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-primary/60 font-medium">
                    استان
                  </label>
                  <select
                    value={shipping.province}
                    onChange={(e) =>
                      updateShipping({ province: e.target.value, city: "" })
                    }
                    className="w-full p-3 bg-background text-xs border border-accent/10 rounded-xl focus:outline-none focus:border-accent/40 cursor-pointer text-primary"
                  >
                    <option value="">انتخاب استان...</option>
                    {Object.keys(IRAN_REGIONS).map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-primary/60 font-medium">
                    شهر
                  </label>
                  <select
                    disabled={!shipping.province}
                    value={shipping.city}
                    onChange={(e) => updateShipping({ city: e.target.value })}
                    className="w-full p-3 bg-background text-xs border border-accent/10 rounded-xl focus:outline-none focus:border-accent/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-primary"
                  >
                    <option value="">انتخاب شهر...</option>
                    {shipping.province &&
                      (IRAN_REGIONS[shipping.province] ?? []).map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[11px] text-primary/60 font-medium">
                    کد پستی ده رقمی
                  </label>
                  <input
                    type="text"
                    value={shipping.zipCode}
                    onChange={(e) =>
                      updateShipping({ zipCode: e.target.value })
                    }
                    placeholder="مثال: 1457896321"
                    className="w-full p-3 bg-background text-xs border border-accent/10 rounded-xl focus:outline-none focus:border-accent/40 text-left text-primary"
                    dir="ltr"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-[11px] text-primary/60 font-medium">
                    نشانی دقیق پستی محل تحویل محموله
                  </label>
                  <textarea
                    rows={3}
                    value={shipping.address}
                    onChange={(e) =>
                      updateShipping({ address: e.target.value })
                    }
                    placeholder="خیابان ولیعصر، نرسیده به میدان ونک، کوچه..."
                    className="w-full p-3 bg-background text-xs border border-accent/10 rounded-xl focus:outline-none focus:border-accent/40 resize-none text-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PAYMENT METHOD VIEW */}
          {currentStep === "payment" && (
            <div className="bg-secondary/10 border border-accent/10 rounded-2xl p-6 space-y-6">
              <div className="flex items-center gap-2 border-b border-accent/10 pb-3">
                <IoCardOutline className="w-5 h-5 text-accent" />
                <h2 className="text-sm font-medium">انتخاب شیوه پرداخت</h2>
              </div>
              <div className="space-y-3">
                {onlinePaymentEnabled && (
                  <label className="flex items-center justify-between p-4 rounded-xl border border-accent/30 bg-background cursor-pointer hover:border-accent/50 transition-all">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="gateway"
                        checked={paymentMethod === "zarinpal"}
                        onChange={() => setPaymentMethod("zarinpal")}
                        className="accent-primary"
                      />
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold block text-primary">
                          پرداخت آنلاین امن (درگاه زرین‌پال)
                        </span>
                        <span className="text-[11px] text-muted-foreground block">
                          پرداخت فوری با کلیه کارت‌های عضو شبکه شتاب
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded-sm text-emerald-700 font-bold">
                      پیشنهادی
                    </span>
                  </label>
                )}

                <label className="flex items-center justify-between p-4 rounded-xl border border-accent/30 bg-background cursor-pointer hover:border-accent/50 transition-all">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="gateway"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="accent-primary"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold block text-primary">
                        پرداخت درب منزل (Cash on Delivery)
                      </span>
                      <span className="text-[11px] text-muted-foreground block">
                        تسویه حساب وجه نهایی پس از تحویل، رویت و تایید اصالت
                        فیزیکی عطر
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] bg-accent/10 px-2 py-0.5 rounded-sm text-accent font-bold">
                    فعال
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* LEFT COLUMN: RECEIPT TOTAL DETAILS */}
        {items.length > 0 && (
          <div className="lg:col-span-4 bg-secondary/30 border border-accent/20 rounded-2xl p-6 lg:sticky lg:top-8 space-y-6">
            <h2 className="text-sm font-medium border-b border-accent/10 pb-3">
              خلاصه صورت‌حساب
            </h2>

            {/* Coupon Code Input */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <IoPricetagOutline className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-primary/40" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="کد تخفیف"
                    className="w-full pr-8 pl-3 py-2 rounded-xl bg-background border border-accent/15 text-xs outline-none focus:border-accent"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={couponLoading || !couponInput.trim()}
                  className="px-3.5 py-2 rounded-xl bg-primary/90 text-background text-xs font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  {couponLoading ? "..." : "اعمال"}
                </button>
              </div>
              {couponFeedback && (
                <p
                  className={`text-[11px] ${appliedCoupon ? "text-emerald-700" : "text-rose-600"}`}
                >
                  {couponFeedback}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-xs text-primary/70">
                <span>تعداد کل اقلام انتخابی</span>
                <span>{totalQuantity.toLocaleString("fa-IR")} عدد</span>
              </div>
              <div className="flex justify-between text-xs text-primary/70">
                <span>مجموع کالاها</span>
                <span>{subtotal.toLocaleString("fa-IR")} تومان</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs text-emerald-700 font-medium">
                  <span>تخفیف ({appliedCoupon?.code})</span>
                  <span>-{discountAmount.toLocaleString("fa-IR")} تومان</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-primary/70">
                <span>هزینه لجیستیک و بسته‌بندی نفیس</span>
                {computedShipping === 0 ? (
                  <span className="text-emerald-700 font-medium">رایگان</span>
                ) : (
                  <span>{computedShipping.toLocaleString("fa-IR")} تومان</span>
                )}
              </div>

              <div className="border-t border-accent/10 pt-4 mt-2 flex justify-between items-baseline">
                <span className="text-sm font-medium">جمع کل نهایی سفارش</span>
                <span className="text-lg font-bold text-primary">
                  {finalTotal.toLocaleString("fa-IR")} تومان
                </span>
              </div>
            </div>

            {/* Step triggers */}
            {currentStep === "review" && (
              <button
                type="button"
                onClick={() => setStep("shipping")}
                className="w-full py-3 bg-primary text-background text-xs font-medium rounded-xl hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center cursor-pointer"
              >
                تأیید و ورود به مرحله اطلاعات ارسال
              </button>
            )}
            {currentStep === "shipping" && (
              <button
                type="button"
                onClick={() => setStep("payment")}
                className="w-full py-3 bg-primary text-background text-xs font-medium rounded-xl hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center cursor-pointer"
              >
                ثبت اطلاعات و رفتن به مرحله تایید سفارش
              </button>
            )}
            {currentStep === "payment" && (
              <button
                type="button"
                onClick={handleFinalOrderSubmit}
                disabled={orderLoading}
                className="w-full py-3 bg-primary text-background text-xs font-bold rounded-xl hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center cursor-pointer gap-2 disabled:opacity-50"
              >
                <IoCheckmarkCircleOutline className="w-4 h-4" />
                {orderLoading
                  ? "در حال ثبت نهایی..."
                  : paymentMethod === "zarinpal"
                    ? "انتقال به درگاه پرداخت آنلاین"
                    : "تایید نهایی و ثبت پرداخت در محل"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
