/**
 * Safe, idempotent production admin bootstrap script.
 * Unlike `src/db/seed.ts`, this NEVER deletes existing records.
 *
 * Usage:
 *   ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="strong-password" pnpm run db:create-admin
 *   # or in Docker:
 *   docker compose run --rm create-admin
 */
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_NAME?.trim() || "مدیر فروشگاه";

if (!connectionString) {
  console.error("❌ DATABASE_URL is not set.");
  process.exit(1);
}

if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
  console.error("❌ Set a valid ADMIN_EMAIL in .env before running create-admin.");
  process.exit(1);
}

if (!adminPassword || adminPassword.length < 8) {
  console.error("❌ Set ADMIN_PASSWORD (minimum 8 characters) in .env before running create-admin.");
  process.exit(1);
}

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

async function main() {
  const existing = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, adminEmail!))
    .limit(1);

  if (existing.length > 0) {
    const existingUser = existing[0];
    if (existingUser.role !== "admin") {
      await db
        .update(schema.user)
        .set({ role: "admin", updatedAt: new Date() })
        .where(eq(schema.user.id, existingUser.id));
      console.log(`✅ Promoted existing user ${adminEmail} to admin.`);
    } else {
      console.log(`ℹ️ Admin user ${adminEmail} already exists. No changes made.`);
    }
    return;
  }

  const userId = `usr_admin_${crypto.randomUUID().slice(0, 8)}`;
  const hashedPassword = await hashPassword(adminPassword!);

  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      name: adminName,
      email: adminEmail!,
      emailVerified: true,
      role: "admin",
    });

    await tx.insert(schema.account).values({
      id: `acc_admin_${crypto.randomUUID().slice(0, 8)}`,
      accountId: userId,
      providerId: "credential",
      userId,
      password: hashedPassword,
    });
  });

  console.log(`✅ Created production admin account: ${adminEmail}`);
}

main()
  .catch((err) => {
    console.error("❌ Failed to bootstrap admin:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
