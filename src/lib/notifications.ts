import { env } from "@/env";
import { escapeHtml } from "./sanitize";

type OrderNotificationPayload = {
  orderId: string;
  customerName: string;
  customerPhone: string;
  city: string;
  province: string;
  total: number;
  paymentMethod: string;
  status: string;
  itemCount: number;
};

async function sendTelegramMessage(text: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;

  try {
    const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        parse_mode: "HTML",
      }),
    });
  } catch (error) {
    console.error("Telegram notification failed:", error);
  }
}

async function sendWebhook(event: string, data: Record<string, unknown>): Promise<void> {
  if (!env.ORDER_WEBHOOK_URL) return;

  try {
    await fetch(env.ORDER_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        timestamp: new Date().toISOString(),
        data,
      }),
    });
  } catch (error) {
    console.error("Order webhook notification failed:", error);
  }
}

export async function notifyNewOrder(payload: OrderNotificationPayload): Promise<void> {
  const paymentLabel =
    payload.paymentMethod === "zarinpal" ? "پرداخت آنلاین (زرین‌پال)" : "پرداخت در محل (COD)";

  const message = [
    `🛍️ <b>سفارش جدید ثبت شد</b>`,
    `کد سفارش: <code>${escapeHtml(payload.orderId)}</code>`,
    `مشتری: ${escapeHtml(payload.customerName)}`,
    `موبایل: ${escapeHtml(payload.customerPhone)}`,
    `مقصد: ${escapeHtml(payload.province)}، ${escapeHtml(payload.city)}`,
    `تعداد اقلام: ${payload.itemCount}`,
    `مبلغ کل: <b>${payload.total.toLocaleString("fa-IR")} تومان</b>`,
    `روش پرداخت: ${paymentLabel}`,
    `وضعیت: ${escapeHtml(payload.status)}`,
  ].join("\n");

  await Promise.allSettled([
    sendTelegramMessage(message),
    sendWebhook("order.created", payload),
  ]);
}

export async function notifyOrderStatusChanged(payload: {
  orderId: string;
  previousStatus: string;
  newStatus: string;
  customerName: string | null;
  customerPhone: string | null;
}): Promise<void> {
  const message = [
    `📦 <b>تغییر وضعیت سفارش</b>`,
    `کد سفارش: <code>${escapeHtml(payload.orderId)}</code>`,
    `مشتری: ${escapeHtml(payload.customerName || "نامشخص")} (${escapeHtml(payload.customerPhone || "-")})`,
    `وضعیت قبلی: ${escapeHtml(payload.previousStatus)}`,
    `وضعیت جدید: <b>${escapeHtml(payload.newStatus)}</b>`,
  ].join("\n");

  await Promise.allSettled([
    sendTelegramMessage(message),
    sendWebhook("order.status_updated", payload),
  ]);
}
