import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));
vi.mock("next/headers", () => ({
  headers: vi.fn(),
}));

import { assertAdmin, assertAuthenticated } from "@/lib/session";

describe("auth guards", () => {
  it("rejects null sessions", () => {
    expect(() => assertAuthenticated(null)).toThrow("UNAUTHORIZED");
    expect(() => assertAdmin(null)).toThrow("UNAUTHORIZED");
  });

  it("allows regular users on assertAuthenticated but rejects them on assertAdmin", () => {
    const userSession = { user: { id: "u1", role: "user" } };
    expect(assertAuthenticated(userSession)).toBe(userSession);
    expect(() => assertAdmin(userSession)).toThrow("FORBIDDEN");
  });

  it("allows admin users on assertAdmin", () => {
    const adminSession = { user: { id: "a1", role: "admin" } };
    expect(assertAdmin(adminSession)).toBe(adminSession);
  });
});
