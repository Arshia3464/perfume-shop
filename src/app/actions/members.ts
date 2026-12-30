"use server";

import { db } from "@/db";
import { user, order } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";

export async function getAllMembersWithStats() {
  try {
    await requireAdmin();

    const members = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
        createdAt: user.createdAt,
        totalOrders: sql<number>`count(${order.id})::int`,
        totalSpent: sql<number>`coalesce(sum(${order.total}), 0)::int`,
      })
      .from(user)
      .leftJoin(order, eq(order.userId, user.id))
      .groupBy(user.id)
      .orderBy(sql`count(${order.id}) desc`);

    return { success: true, data: members };
  } catch (error) {
    console.error("Failed to fetch members:", error);
    return { success: false, data: [] };
  }
}

export async function updateMemberRole(
  targetUserId: string,
  newRole: "user" | "admin",
) {
  try {
    const session = await requireAdmin();

    if (newRole !== "user" && newRole !== "admin") {
      return { success: false, error: "نقش کاربری نامعتبر است." };
    }

    if (session.user.id === targetUserId && newRole !== "admin") {
      return {
        success: false,
        error: "شما نمی‌توانید سطح دسترسی مدیریت خودتان را حذف کنید.",
      };
    }

    await db
      .update(user)
      .set({ role: newRole, updatedAt: new Date() })
      .where(eq(user.id, targetUserId));

    revalidatePath("/admin/members");
    return { success: true };
  } catch (error) {
    console.error("Failed to update member role:", error);
    return { success: false, error: "خطا در تغییر نقش کاربر." };
  }
}
