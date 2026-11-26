import FetchService from "@/config/fetch";
import { Quoter } from "@/entities/Quoter";

interface GetQuotersResponse {
  success: boolean;
  quotersPending: Quoter[];
  quotersPayment: Quoter[];
  quotersProcess: Quoter[];
  quotersCompleted: Quoter[];
}

interface PatchQuoterResponse {
  success: boolean;
  orderNumber?: number;
  allFinished?: boolean;
  message?: string;
}

export class QuoterRepository {
  private _service: any;
  private static _instance: QuoterRepository;

  constructor(service: any) {
    this._service = service;
  }

  public static instance(token?: string): QuoterRepository {
    // Server renders pass the request token: build a per-call instance so each
    // request uses its own session cookie. The browser (no token) reuses the
    // singleton and relies on the same-origin cookie.
    if (token) return new this(FetchService._get(token));
    return this._instance ?? (this._instance = new this(FetchService._get()));
  }

  saveQuoter(body: any): Promise<{ success: boolean; quoterNumber: number }> {
    return this._service.post("/admin/quoter/api", body);
  }

  getQuoters(query?: any): Promise<GetQuotersResponse> {
    return this._service.get("/admin/quoter/api", query?.options);
  }

  markAsPaid(quoterId: string): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "MARK_PAID",
      quoterId,
    });
  }

  startOrder(quoterId: string): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "START_ORDER",
      quoterId,
    });
  }

  updateDateLimit(
    quoterId: string,
    dateLimit: string,
  ): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "UPDATE_DATE_LIMIT",
      quoterId,
      dateLimit,
    });
  }

  deleteQuoter(quoterId: string): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "DELETE",
      quoterId,
    });
  }

  toggleProductFinished(
    quoterId: string,
    productIndex: number,
  ): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "TOGGLE_PRODUCT",
      quoterId,
      productIndex,
    });
  }

  toggleCustomProductFinished(
    quoterId: string,
    productIndex: number,
  ): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "TOGGLE_CUSTOM_PRODUCT",
      quoterId,
      productIndex,
    });
  }

  setInvoiceNumber(
    quoterId: string,
    invoiceNumber: string,
  ): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "SET_INVOICE",
      quoterId,
      invoiceNumber,
    });
  }

  updateShipping(
    quoterId: string,
    shippingCost: number,
    shippingType?: string | null,
  ): Promise<
    PatchQuoterResponse & {
      shippingCost?: number;
      shippingType?: string | null;
      totalAmount?: number;
    }
  > {
    return this._service.patch("/admin/quoter/api", {
      action: "UPDATE_SHIPPING",
      quoterId,
      shippingCost,
      shippingType: shippingType ?? null,
    });
  }

  editQuoter(
    quoterId: string,
    body: {
      products: any[];
      customProducts: any[];
      discount: number;
      shippingCost: number;
      shippingType: string | null;
      totalAmount: number;
    },
  ): Promise<PatchQuoterResponse> {
    return this._service.patch("/admin/quoter/api", {
      action: "EDIT_QUOTER",
      quoterId,
      ...body,
    });
  }
}
