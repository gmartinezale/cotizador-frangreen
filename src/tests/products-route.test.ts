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

vi.mock("@/models/product", () => ({
  default: {
    find: vi.fn(),
    create: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}));

import { POST, PUT } from "@/app/admin/products/api/route";
import Product from "@/models/product";

const PRODUCT_ID = "64b7f0c2a1b2c3d4e5f60718";

function jsonRequest(method: string, body: unknown) {
  return new Request("http://localhost/admin/products/api", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("/admin/products/api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Zod 4 applies `.default([])` even inside `.optional()`. An omitted
  // `extras` must stay undefined so Mongoose leaves the stored extras alone.
  it("does not overwrite stored extras when PUT omits them", async () => {
    vi.mocked(Product.findOneAndUpdate).mockResolvedValue({
      _id: PRODUCT_ID,
    } as never);

    const response = await PUT(
      jsonRequest("PUT", {
        id: PRODUCT_ID,
        name: "Polera",
        types: [{ description: "Adulto", price: 9990 }],
      }),
    );

    expect(response.status).toBe(200);
    const [, update] = vi.mocked(Product.findOneAndUpdate).mock.calls[0];
    expect(update).toMatchObject({ name: "Polera", extras: undefined });
    const [type] = (update as { types: Record<string, unknown>[] }).types;
    expect(type.finishes).toBeUndefined();
    expect(type.extras).toBeUndefined();
  });

  it("keeps extras that PUT sends", async () => {
    vi.mocked(Product.findOneAndUpdate).mockResolvedValue({
      _id: PRODUCT_ID,
    } as never);
    const extras = [{ description: "Bordado", price: 2000 }];

    await PUT(
      jsonRequest("PUT", {
        id: PRODUCT_ID,
        name: "Polera",
        types: [{ description: "Adulto", price: 9990 }],
        extras,
      }),
    );

    const [, update] = vi.mocked(Product.findOneAndUpdate).mock.calls[0];
    expect(update).toMatchObject({ extras });
  });

  it("returns 400 with the issues list when the payload is invalid", async () => {
    const response = await POST(jsonRequest("POST", { name: "", types: [] }));

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.success).toBe(false);
    expect(Array.isArray(body.errors)).toBe(true);
    expect(body.errors.length).toBeGreaterThan(0);
    expect(Product.create).not.toHaveBeenCalled();
  });
});
