import { db } from "@/db";
import { coupon } from "@/db/schema";
import { desc } from "drizzle-orm";
import CouponsClient from "./CouponsClient";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const rows = await db
    .select()
    .from(coupon)
    .orderBy(desc(coupon.createdAt));

  return <CouponsClient initialCoupons={rows} />;
}
