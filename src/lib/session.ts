import { auth } from "./auth";
import { headers } from "next/headers";

export async function getSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export function assertAuthenticated<
  T extends { user: { id: string; role?: string | null } } | null | undefined,
>(session: T): NonNullable<T> {
  if (!session?.user) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export function assertAdmin<
  T extends { user: { id: string; role?: string | null } } | null | undefined,
>(session: T): NonNullable<T> {
  const authed = assertAuthenticated(session);
  if (authed.user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return authed;
}

export async function requireUser() {
  const session = await getSession();
  return assertAuthenticated(session);
}

export async function requireAdmin() {
  const session = await getSession();
  return assertAdmin(session);
}
