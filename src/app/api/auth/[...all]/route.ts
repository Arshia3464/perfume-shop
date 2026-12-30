import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`auth:${ip}`, 25, 15 * 60 * 1000);

  if (!limit.allowed) {
    return Response.json(
      {
        error: "تعداد درخواست‌های احراز هویت بیش از حد مجاز است. لطفا دقایقی دیگر تلاش کنید.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
    );
  }

  return handler.POST(request);
}
