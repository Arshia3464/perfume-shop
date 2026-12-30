import { env } from "@/env";

function getZarinpalEndpoints() {
  const isSandbox = env.ZARINPAL_SANDBOX;
  return {
    requestUrl: isSandbox
      ? "https://sandbox.zarinpal.com/pg/v4/payment/request.json"
      : "https://payment.zarinpal.com/pg/v4/payment/request.json",
    verifyUrl: isSandbox
      ? "https://sandbox.zarinpal.com/pg/v4/payment/verify.json"
      : "https://payment.zarinpal.com/pg/v4/payment/verify.json",
    startPayBase: isSandbox
      ? "https://sandbox.zarinpal.com/pg/StartPay/"
      : "https://payment.zarinpal.com/pg/StartPay/",
  };
}

export function isZarinpalConfigured(): boolean {
  return Boolean(env.ZARINPAL_MERCHANT_ID);
}

export async function requestZarinpalPayment(params: {
  amountToman: number;
  description: string;
  callbackUrl: string;
  mobile?: string;
  email?: string;
}): Promise<{ authority: string; paymentUrl: string }> {
  if (!env.ZARINPAL_MERCHANT_ID) {
    throw new Error("ZARINPAL_NOT_CONFIGURED");
  }

  const { requestUrl, startPayBase } = getZarinpalEndpoints();

  // Zarinpal v4 expects amount in Rials (or Toman if currency: "IRT" is passed)
  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      merchant_id: env.ZARINPAL_MERCHANT_ID,
      amount: params.amountToman,
      currency: "IRT",
      description: params.description,
      callback_url: params.callbackUrl,
      metadata: {
        ...(params.mobile ? { mobile: params.mobile } : {}),
        ...(params.email ? { email: params.email } : {}),
      },
    }),
  });

  const json = await response.json();
  const authority: string | undefined = json?.data?.authority;
  const code: number | undefined = json?.data?.code;

  if (!response.ok || code !== 100 || !authority) {
    throw new Error(
      `ZARINPAL_REQUEST_FAILED:${json?.errors?.message || response.status}`,
    );
  }

  return {
    authority,
    paymentUrl: `${startPayBase}${authority}`,
  };
}

export async function verifyZarinpalPayment(params: {
  authority: string;
  amountToman: number;
}): Promise<{ verified: boolean; refId?: number }> {
  if (!env.ZARINPAL_MERCHANT_ID) {
    throw new Error("ZARINPAL_NOT_CONFIGURED");
  }

  const { verifyUrl } = getZarinpalEndpoints();

  const response = await fetch(verifyUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      merchant_id: env.ZARINPAL_MERCHANT_ID,
      amount: params.amountToman,
      authority: params.authority,
    }),
  });

  const json = await response.json();
  const code: number | undefined = json?.data?.code;

  if (response.ok && (code === 100 || code === 101)) {
    return {
      verified: true,
      refId: json?.data?.ref_id,
    };
  }

  return { verified: false };
}
