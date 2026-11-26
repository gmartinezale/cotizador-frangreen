import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Mocks must be declared before any imports ──────────────────────────────

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue({ get: () => null }),
  cookies: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

// Auth: always return a valid session so auth checks pass
vi.mock("@/lib/dal", () => ({
  getSession: vi.fn().mockResolvedValue({
    userId: "507f1f77bcf86cd799439011",
    email: "test@example.com",
  }),
}));

// DB connection: no-op
vi.mock("@/lib/mongo", () => ({
  connectDB: vi.fn().mockResolvedValue(undefined),
}));

// RateLimit model (used by security.ts, never called from this route)
vi.mock("@/models/rateLimit", () => ({
  default: { findOneAndUpdate: vi.fn() },
}));

// Sequence model
vi.mock("@/models/sequence", () => ({
  default: {
    findOneAndUpdate: vi
      .fn()
      .mockResolvedValue({ sequence: { order: 42, quoter: 1 } }),
  },
}));

// Quoter model — each test configures its own return values
vi.mock("@/models/quoter", () => ({
  default: {
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findOneAndUpdate: vi.fn(),
    aggregate: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
  },
}));

// Partial mock of security: keep real isValidObjectId/invalidIdResponse,
// but mock validateOrigin so it always passes (tested separately in security.test.ts)
vi.mock("@/lib/security", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/security")>();
  return {
    ...actual,
    validateOrigin: vi.fn().mockResolvedValue(true),
  };
});

// ── Imports after mocks ─────────────────────────────────────────────────────
import { GET, PATCH } from "@/app/admin/quoter/api/route";
import QuoterModel from "@/models/quoter";
import SequenceModel from "@/models/sequence";

// ── Helpers ─────────────────────────────────────────────────────────────────
const VALID_ID = "507f1f77bcf86cd799439011";

function patchReq(body: unknown) {
  return new Request("http://localhost/admin/quoter/api", {
    method: "PATCH",
    // No "origin" header → validateOrigin returns true (same-origin server request)
    headers: { "Content-Type": "application/json", host: "localhost" },
    body: JSON.stringify(body),
  });
}

// A minimal quoter document that has 2 products and 1 custom product
function mockQuoter(overrides: object = {}) {
  return {
    products: [{ isFinished: false }, { isFinished: true }],
    customProducts: [{ isFinished: false }],
    status: "EN PROCESO",
    statusChanges: [],
    save: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

// ── Test suites ──────────────────────────────────────────────────────────────

describe("PATCH /admin/quoter/api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // clearAllMocks keeps queued mockResolvedValueOnce values; reset the
    // per-test Quoter mocks so an unconsumed value cannot leak into later tests.
    vi.mocked(QuoterModel.findById).mockReset();
    vi.mocked(QuoterModel.findByIdAndUpdate).mockReset();
    vi.mocked(QuoterModel.findOneAndUpdate).mockReset();
  });

  // ── Action enum validation ─────────────────────────────────────────────────
  describe("action enum validation", () => {
    it("returns 400 for an unknown action", async () => {
      const res = await PATCH(
        patchReq({ action: "DROP_TABLE", quoterId: VALID_ID }),
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.message).toMatch(/acción no válida/i);
    });

    it("returns 400 when action is missing", async () => {
      const res = await PATCH(patchReq({ quoterId: VALID_ID }));
      expect(res.status).toBe(400);
    });

    it("returns 400 for an empty action string", async () => {
      const res = await PATCH(patchReq({ action: "", quoterId: VALID_ID }));
      expect(res.status).toBe(400);
    });

    it("does not reject DELETE action at the enum stage", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        active: false,
        status: "ANULADO",
      } as never);
      const res = await PATCH(
        patchReq({ action: "DELETE", quoterId: VALID_ID }),
      );
      // Should reach DB layer and return 200, not fail at enum check
      expect(res.status).toBe(200);
    });
  });

  // ── quoterId ObjectId validation ───────────────────────────────────────────
  describe("quoterId ObjectId validation", () => {
    it("returns 400 for a plain string quoterId", async () => {
      const res = await PATCH(
        patchReq({ action: "DELETE", quoterId: "not-an-id" }),
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
    });

    it("returns 400 for a SQL injection string as quoterId", async () => {
      const res = await PATCH(
        patchReq({ action: "DELETE", quoterId: "' OR 1=1--" }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 for a NoSQL operator as quoterId", async () => {
      const res = await PATCH(
        patchReq({ action: "DELETE", quoterId: '{"$gt":""}' }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when quoterId is missing", async () => {
      const res = await PATCH(patchReq({ action: "DELETE" }));
      expect(res.status).toBe(400);
    });

    it("proceeds past validation with a valid ObjectId", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        active: false,
        status: "ANULADO",
      } as never);
      const res = await PATCH(
        patchReq({ action: "DELETE", quoterId: VALID_ID }),
      );
      expect(res.status).toBe(200);
    });
  });

  // ── productIndex bounds validation (TOGGLE_PRODUCT) ───────────────────────
  describe("TOGGLE_PRODUCT — productIndex validation", () => {
    it("returns 400 when productIndex is a string instead of a number", async () => {
      const res = await PATCH(
        patchReq({
          action: "TOGGLE_PRODUCT",
          quoterId: VALID_ID,
          productIndex: "0",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when productIndex is negative", async () => {
      const res = await PATCH(
        patchReq({
          action: "TOGGLE_PRODUCT",
          quoterId: VALID_ID,
          productIndex: -1,
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when productIndex is beyond the products array length", async () => {
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
        mockQuoter() as never,
      );
      const res = await PATCH(
        patchReq({
          action: "TOGGLE_PRODUCT",
          quoterId: VALID_ID,
          productIndex: 99,
        }),
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.message).toMatch(/fuera de rango/i);
    });

    it("succeeds for a productIndex within bounds", async () => {
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
        mockQuoter() as never,
      );
      const res = await PATCH(
        patchReq({
          action: "TOGGLE_PRODUCT",
          quoterId: VALID_ID,
          productIndex: 0,
        }),
      );
      expect(res.status).toBe(200);
    });
  });

  // ── productIndex bounds validation (TOGGLE_CUSTOM_PRODUCT) ────────────────
  describe("TOGGLE_CUSTOM_PRODUCT — productIndex validation", () => {
    it("returns 400 when productIndex is missing (undefined)", async () => {
      const res = await PATCH(
        patchReq({ action: "TOGGLE_CUSTOM_PRODUCT", quoterId: VALID_ID }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when productIndex is out of customProducts bounds", async () => {
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
        mockQuoter() as never,
      );
      const res = await PATCH(
        patchReq({
          action: "TOGGLE_CUSTOM_PRODUCT",
          quoterId: VALID_ID,
          productIndex: 50,
        }),
      );
      expect(res.status).toBe(400);
    });

    it("succeeds for a valid customProduct index", async () => {
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
        mockQuoter() as never,
      );
      const res = await PATCH(
        patchReq({
          action: "TOGGLE_CUSTOM_PRODUCT",
          quoterId: VALID_ID,
          productIndex: 0,
        }),
      );
      expect(res.status).toBe(200);
    });
  });

  // ── invoiceNumber validation (SET_INVOICE) ─────────────────────────────────
  describe("SET_INVOICE — invoiceNumber validation", () => {
    it("returns 400 for an XSS payload as invoiceNumber", async () => {
      const res = await PATCH(
        patchReq({
          action: "SET_INVOICE",
          quoterId: VALID_ID,
          invoiceNumber: "<script>alert(1)</script>",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 for an empty invoiceNumber", async () => {
      const res = await PATCH(
        patchReq({
          action: "SET_INVOICE",
          quoterId: VALID_ID,
          invoiceNumber: "",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 for an invoiceNumber longer than 50 characters", async () => {
      const res = await PATCH(
        patchReq({
          action: "SET_INVOICE",
          quoterId: VALID_ID,
          invoiceNumber: "A".repeat(51),
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 for an invoiceNumber with spaces", async () => {
      const res = await PATCH(
        patchReq({
          action: "SET_INVOICE",
          quoterId: VALID_ID,
          invoiceNumber: "INV 001",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("accepts a valid alphanumeric invoice number with hyphens", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        invoiceNumber: "INV-2024-001",
      } as never);
      const res = await PATCH(
        patchReq({
          action: "SET_INVOICE",
          quoterId: VALID_ID,
          invoiceNumber: "INV-2024-001",
        }),
      );
      expect(res.status).toBe(200);
    });

    it("uses the sanitized invoiceNumber from Zod (not raw input) when updating DB", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        invoiceNumber: "REC001",
      } as never);
      await PATCH(
        patchReq({
          action: "SET_INVOICE",
          quoterId: VALID_ID,
          invoiceNumber: "REC001",
        }),
      );
      expect(QuoterModel.findByIdAndUpdate).toHaveBeenCalledWith(
        VALID_ID,
        { invoiceNumber: "REC001" },
        { new: true },
      );
    });
  });

  // ── dateLimit validation (UPDATE_DATE_LIMIT) ───────────────────────────────
  describe("UPDATE_DATE_LIMIT — dateLimit validation", () => {
    it("returns 400 for a natural language date string", async () => {
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: "next monday",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 for a date with trailing injection payload", async () => {
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: "2024-01-01T00:00:00Z; DROP TABLE users",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 for a DD/MM/YYYY formatted date (not ISO 8601)", async () => {
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: "31/12/2025",
        }),
      );
      expect(res.status).toBe(400);
    });

    it("accepts a valid ISO 8601 UTC datetime", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        dateLimit: new Date("2025-12-31T23:59:59.000Z"),
      } as never);
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: "2025-12-31T23:59:59.000Z",
        }),
      );
      expect(res.status).toBe(200);
    });

    it("accepts the YYYY-MM-DD value emitted by date inputs", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        dateLimit: new Date("2025-12-31"),
      } as never);
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: "2025-12-31",
        }),
      );

      expect(res.status).toBe(200);
      expect(QuoterModel.findByIdAndUpdate).toHaveBeenCalledWith(
        VALID_ID,
        { dateLimit: new Date("2025-12-31") },
        { new: true },
      );
    });

    it("rejects an invalid calendar date", async () => {
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: "2025-02-30",
        }),
      );

      expect(res.status).toBe(400);
    });

    it("accepts null to clear the date limit", async () => {
      vi.mocked(QuoterModel.findByIdAndUpdate).mockResolvedValueOnce({
        dateLimit: null,
      } as never);
      const res = await PATCH(
        patchReq({
          action: "UPDATE_DATE_LIMIT",
          quoterId: VALID_ID,
          dateLimit: null,
        }),
      );
      expect(res.status).toBe(200);
    });
  });

  // ── MARK_PAID status guard ─────────────────────────────────────────────────
  describe("MARK_PAID — status guard", () => {
    it("marks a PENDIENTE quotation as paid with a conditional update", async () => {
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
        mockQuoter({ status: "PENDIENTE" }) as never,
      );
      vi.mocked(QuoterModel.findOneAndUpdate).mockResolvedValueOnce({
        status: "PAGADO",
        orderNumber: 42,
      } as never);

      const res = await PATCH(
        patchReq({ action: "MARK_PAID", quoterId: VALID_ID }),
      );

      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({
        success: true,
        orderNumber: 42,
      });
      expect(SequenceModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
      expect(QuoterModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: VALID_ID, status: "PENDIENTE" },
        expect.objectContaining({ status: "PAGADO", orderNumber: 42 }),
        { new: true },
      );
      expect(QuoterModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it.each(["PAGADO", "EN PROCESO", "COMPLETA", "ANULADO"])(
      "returns 400 from %s without allocating an order number",
      async (status) => {
        vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
          mockQuoter({ status }) as never,
        );

        const res = await PATCH(
          patchReq({ action: "MARK_PAID", quoterId: VALID_ID }),
        );

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.success).toBe(false);
        expect(body.message).toBe(
          "La cotización debe estar en estado PENDIENTE",
        );
        expect(SequenceModel.findOneAndUpdate).not.toHaveBeenCalled();
        expect(QuoterModel.findOneAndUpdate).not.toHaveBeenCalled();
        expect(QuoterModel.findByIdAndUpdate).not.toHaveBeenCalled();
      },
    );

    it("returns 404 without allocating an order number when the quotation does not exist", async () => {
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(null as never);

      const res = await PATCH(
        patchReq({ action: "MARK_PAID", quoterId: VALID_ID }),
      );

      expect(res.status).toBe(404);
      expect(SequenceModel.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it("returns 400 and keeps the stored orderNumber when a concurrent request already paid it", async () => {
      // Both double-click requests read PENDIENTE, but the second conditional
      // update matches nothing because the first one already set PAGADO.
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(
        mockQuoter({ status: "PENDIENTE" }) as never,
      );
      vi.mocked(QuoterModel.findOneAndUpdate).mockResolvedValueOnce(
        null as never,
      );

      const res = await PATCH(
        patchReq({ action: "MARK_PAID", quoterId: VALID_ID }),
      );

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.message).toBe("La cotización debe estar en estado PENDIENTE");
      expect(QuoterModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: VALID_ID, status: "PENDIENTE" },
        expect.anything(),
        { new: true },
      );
      expect(QuoterModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });
  });

  // ── EDIT_QUOTER multiplier persistence ─────────────────────────────────────
  describe("EDIT_QUOTER — multiplier", () => {
    function editBody(products: object[]) {
      return {
        action: "EDIT_QUOTER",
        quoterId: VALID_ID,
        totalAmount: 10000,
        discount: 0,
        shippingCost: 0,
        shippingType: null,
        customProducts: [],
        products,
      };
    }

    const lineProduct = {
      product: VALID_ID,
      productType: { description: "A5", price: 1000 },
      amount: 10,
      price: 1000,
      isFinished: false,
      extras: [],
    };

    it("persists the multiplier sent by the client", async () => {
      const quoter = mockQuoter({
        status: "PENDIENTE",
        products: [],
        customProducts: [],
      });
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(quoter as never);

      const res = await PATCH(
        patchReq(editBody([{ ...lineProduct, multiplier: 4 }])),
      );

      expect(res.status).toBe(200);
      expect(quoter.save).toHaveBeenCalledTimes(1);
      expect(quoter.products).toHaveLength(1);
      expect(quoter.products[0]).toMatchObject({ multiplier: 4, amount: 10 });
    });

    it("still defaults a missing multiplier to 1", async () => {
      const quoter = mockQuoter({
        status: "PENDIENTE",
        products: [],
        customProducts: [],
      });
      vi.mocked(QuoterModel.findById).mockResolvedValueOnce(quoter as never);

      const res = await PATCH(patchReq(editBody([lineProduct])));

      expect(res.status).toBe(200);
      expect(quoter.products[0]).toMatchObject({ multiplier: 1 });
    });
  });
});

// ── GET projection used by the dashboard and EditQuoterModal ─────────────────
describe("GET /admin/quoter/api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("projects the stored line multiplier so editors can send it back", async () => {
    vi.mocked(QuoterModel.aggregate).mockResolvedValueOnce([] as never);

    const res = await GET();

    expect(res.status).toBe(200);
    const pipeline = vi.mocked(QuoterModel.aggregate).mock.calls[0][0] as any[];
    const project = pipeline.find((stage) => stage.$project?.products);
    expect(project.$project.products.$map.in.multiplier).toBe(
      "$$product.multiplier",
    );
  });
});
