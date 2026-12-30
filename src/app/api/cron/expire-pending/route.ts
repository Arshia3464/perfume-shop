import { expireStalePendingOrders } from "@/lib/expire-orders";
import { env } from "@/env";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (env.CRON_SECRET) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const expired = await expireStalePendingOrders();
    return Response.json({ ok: true, expired });
  } catch (error) {
    console.error("Pending order expiry sweep failed:", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
