import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ProductRepository } from "@/data/products.repository";
import { QuoterRepository } from "@/data/quoter.repository";
import { SettingsRepository } from "@/data/settings.repository";

// Server renders call XRepository.instance(token) with the request's session
// cookie. Each call must use that token, even after earlier renders and when
// requests overlap.

const fetchMock = vi.fn();

function cookiesSent(): Array<string | undefined> {
  return fetchMock.mock.calls.map(
    ([, init]) => (init as { headers: Record<string, string> }).headers.cookie,
  );
}

const repositories = [
  {
    name: "QuoterRepository",
    call: (token?: string) => QuoterRepository.instance(token).getQuoters(),
  },
  {
    name: "ProductRepository",
    call: (token?: string) => ProductRepository.instance(token).getProducts(),
  },
  {
    name: "SettingsRepository",
    call: (token?: string) => SettingsRepository.instance(token).getSettings(),
  },
];

describe("server-side repository tokens", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "http://localhost:3002");
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => ({
      json: async () => ({ success: true }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterAll(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each(repositories)(
    "$name sends the token of each call, not the first one",
    async ({ call }) => {
      await call("token-a");
      await call("token-b");

      expect(cookiesSent()).toEqual(["session=token-a", "session=token-b"]);
    },
  );

  it.each(repositories)(
    "$name keeps concurrent requests' cookies apart",
    async ({ call }) => {
      await Promise.all([call("token-c"), call("token-d")]);

      expect(cookiesSent()).toEqual(["session=token-c", "session=token-d"]);
    },
  );

  it("does not cache token-bound instances", () => {
    expect(QuoterRepository.instance("token-e")).not.toBe(
      QuoterRepository.instance("token-e"),
    );
  });

  it("keeps the browser singleton without a server cookie", async () => {
    await QuoterRepository.instance("token-f").getQuoters();
    const browserRepo = QuoterRepository.instance();

    expect(QuoterRepository.instance()).toBe(browserRepo);

    await browserRepo.getQuoters();
    expect(cookiesSent()).toEqual(["session=token-f", undefined]);
  });
});
