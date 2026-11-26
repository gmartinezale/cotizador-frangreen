import FetchService from "@/config/fetch";

interface Settings {
  shippingCost: number;
}

interface GetSettingsResponse {
  success: boolean;
  settings: Settings;
}

interface UpdateSettingsResponse {
  success: boolean;
  settings: Settings;
}

export class SettingsRepository {
  private _service: any;
  private static _instance: SettingsRepository;

  constructor(service: any) {
    this._service = service;
  }

  public static instance(token?: string): SettingsRepository {
    // Server renders pass the request token: build a per-call instance so each
    // request uses its own session cookie. The browser (no token) reuses the
    // singleton and relies on the same-origin cookie.
    if (token) return new this(FetchService._get(token));
    return this._instance ?? (this._instance = new this(FetchService._get()));
  }

  getSettings(): Promise<GetSettingsResponse> {
    return this._service.get("/admin/settings/api");
  }

  updateSettings(body: Settings): Promise<UpdateSettingsResponse> {
    return this._service.put("/admin/settings/api", body);
  }
}
