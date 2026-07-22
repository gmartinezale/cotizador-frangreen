import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/dal", () => ({
  getSession: vi.fn().mockResolvedValue({ userId: "test-user" }),
}));

vi.mock("@/lib/mongo", () => ({
  connectDB: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/security", () => ({
  unauthorizedResponse: vi.fn(),
  validateOrigin: vi.fn().mockResolvedValue(true),
  safeErrorLog: vi.fn(),
}));

vi.mock("@/models/settings", () => ({
  default: {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    create: vi.fn(),
  },
}));

import { GET, PUT } from "@/app/admin/settings/api/route";
import Settings from "@/models/settings";

describe("/admin/settings/api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the persisted settings without writing on GET", async () => {
    const settings = { shippingCost: 4500 };
    const lean = vi.fn().mockResolvedValue(settings);
    vi.mocked(Settings.findOne).mockReturnValue({ lean } as never);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true, settings });
    expect(Settings.create).not.toHaveBeenCalled();
    expect(Settings.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("returns an in-memory default without creating settings on GET", async () => {
    const lean = vi.fn().mockResolvedValue(null);
    vi.mocked(Settings.findOne).mockReturnValue({ lean } as never);

    const response = await GET();

    await expect(response.json()).resolves.toEqual({
      success: true,
      settings: { shippingCost: 0 },
    });
    expect(Settings.create).not.toHaveBeenCalled();
    expect(Settings.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("keeps PUT as the explicit upsert path", async () => {
    vi.mocked(Settings.findOneAndUpdate).mockResolvedValue({
      shippingCost: 6200,
    } as never);

    const response = await PUT(
      new Request("http://localhost/admin/settings/api", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shippingCost: 6200 }),
      }),
    );

    await expect(response.json()).resolves.toEqual({
      success: true,
      settings: { shippingCost: 6200 },
    });
    expect(Settings.findOneAndUpdate).toHaveBeenCalledWith(
      {},
      { shippingCost: 6200 },
      { upsert: true, new: true },
    );
  });
});
