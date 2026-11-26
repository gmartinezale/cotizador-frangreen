import { beforeEach, describe, expect, it, vi } from "vitest";

// ── Mocks must be declared before any imports ──────────────────────────────

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue({ get: () => null }),
  cookies: vi.fn(),
}));

vi.mock("@/lib/dal", () => ({
  getSession: vi.fn(),
}));

vi.mock("@/lib/mongo", () => ({
  connectDB: vi.fn().mockResolvedValue(undefined),
}));

// RateLimit model (imported by security.ts, never called from this route)
vi.mock("@/models/rateLimit", () => ({
  default: { findOneAndUpdate: vi.fn() },
}));

vi.mock("@/models/quoter", () => ({
  default: { findOne: vi.fn() },
}));

// ── Imports after mocks ─────────────────────────────────────────────────────
import { NextRequest } from "next/server";
import { GET } from "@/app/api/quoter/[quoterNumber]/route";
import { getSession } from "@/lib/dal";
import { connectDB } from "@/lib/mongo";
import QuoterModel from "@/models/quoter";

function callGet(quoterNumber: string) {
  return GET(new NextRequest(`http://localhost/api/quoter/${quoterNumber}`), {
    params: Promise.resolve({ quoterNumber }),
  });
}

describe("GET /api/quoter/[quoterNumber]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 without a session and does not touch the database", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null as never);

    const res = await callGet("1001");

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({
      success: false,
      message: "No autorizado",
    });
    expect(connectDB).not.toHaveBeenCalled();
    expect(QuoterModel.findOne).not.toHaveBeenCalled();
  });

  it("returns the quotation for an authenticated session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce({
      userId: "507f1f77bcf86cd799439011",
    } as never);
    const quoter = { quoterNumber: 1001, artist: "Artista" };
    const lean = vi.fn().mockResolvedValue(quoter);
    const populate = vi.fn().mockReturnValue({ lean });
    vi.mocked(QuoterModel.findOne).mockReturnValueOnce({ populate } as never);

    const res = await callGet("1001");

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ success: true, quoter });
    expect(QuoterModel.findOne).toHaveBeenCalledWith({ quoterNumber: 1001 });
  });
});
