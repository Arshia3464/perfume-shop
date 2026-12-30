import crypto from "node:crypto";
import { expireStalePendingOrders } from "@/lib/expire-orders";
import { env } from "@/env";

export const dynamic = "force-dynamic";

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  // Fail closed: endpoint is disabled unless CRON_SECRET is configured
  if (!env.CRON_SECRET) {
    return Response.json(
      { error: "CRON_SECRET is not configured" },
      { status: 503 },
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const expected = `Bearer ${env.CRON_SECRET}`;
  if (!constantTimeEquals(authHeader, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const expired = await expireStalePendingOrders();
    return Response.json({ ok: true, expired });
  } catch (error) {
    console.error("Pending order expiry sweep failed:", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
