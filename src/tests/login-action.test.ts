import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/security", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ success: true }),
  getClientIP: vi.fn().mockResolvedValue("127.0.0.1"),
  safeErrorLog: vi.fn(),
}));

vi.mock("@/lib/mongo", () => ({
  connectDB: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/session", () => ({
  createSession: vi.fn(),
  deleteSession: vi.fn(),
}));

vi.mock("@/models/user", () => ({
  default: { findOne: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

import { authenticate } from "@/lib/actions";
import User from "@/models/user";

function form(email: string, password: string) {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}

describe("authenticate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(User.findOne).mockResolvedValue(null as never);
  });

  // Zod 4 runs `trim` in declaration order: trimming after `email()` would
  // reject an address with surrounding spaces (for example from autofill).
  it("trims the email before validating it", async () => {
    const result = await authenticate(
      undefined,
      form("  ventas@example.com ", "secret123"),
    );

    expect(result?.errors).toBeUndefined();
    expect(User.findOne).toHaveBeenCalledWith({ email: "ventas@example.com" });
  });

  it("returns field errors without querying for an invalid email", async () => {
    const result = await authenticate(undefined, form("no-es-email", "1"));

    expect(result?.errors?.email?.length).toBeGreaterThan(0);
    expect(result?.errors?.password?.length).toBeGreaterThan(0);
    expect(User.findOne).not.toHaveBeenCalled();
  });
});
