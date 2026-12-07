import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatBandCurrency,
  payBandSchema,
  payBandsService,
} from "./pay-bands.service";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe("payBandsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates ordered and flat ranges in payBandSchema and rejects out-of-order or negative values", () => {
    expect(
      payBandSchema.safeParse({
        orgLevelId: "ol-1",
        jobGroupId: "jg-1",
        minBasePayUsd: 100000,
        midBasePayUsd: 100000,
        maxBasePayUsd: 100000,
      }).success
    ).toBe(true);

    expect(
      payBandSchema.safeParse({
        orgLevelId: "ol-1",
        jobGroupId: "jg-1",
        minBasePayUsd: 120000,
        midBasePayUsd: 110000,
        maxBasePayUsd: 150000,
      }).success
    ).toBe(false);

    expect(
      payBandSchema.safeParse({
        orgLevelId: "ol-1",
        jobGroupId: "jg-1",
        minBasePayUsd: -1,
        midBasePayUsd: 100000,
        maxBasePayUsd: 150000,
      }).success
    ).toBe(false);
  });

  it("lists pay bands with encoded search and filter query params", async () => {
    mockApiFetch.mockResolvedValue({ payBands: [] });

    await payBandsService.list({
      search: " IC4 ",
      orgLevelId: "ol-1",
      jobGroupId: "jg-1",
    });

    expect(mockApiFetch).toHaveBeenCalledWith(
      "/pay-bands?search=IC4&orgLevelId=ol-1&jobGroupId=jg-1",
      { method: "GET" }
    );
  });

  it("creates, updates, and deletes pay bands via the expected endpoints", async () => {
    mockApiFetch.mockResolvedValue({ payBand: { id: "pb-1" } });

    await payBandsService.create({
      orgLevelId: "ol-1",
      jobGroupId: "jg-1",
      minBasePayUsd: 100000,
      midBasePayUsd: 125000,
      maxBasePayUsd: 150000,
    });
    expect(mockApiFetch).toHaveBeenCalledWith("/pay-bands", {
      method: "POST",
      body: JSON.stringify({
        orgLevelId: "ol-1",
        jobGroupId: "jg-1",
        minBasePayUsd: 100000,
        midBasePayUsd: 125000,
        maxBasePayUsd: 150000,
      }),
    });

    await payBandsService.update("pb-1", {
      minBasePayUsd: 105000,
      midBasePayUsd: 130000,
      maxBasePayUsd: 155000,
    });
    expect(mockApiFetch).toHaveBeenCalledWith("/pay-bands/pb-1", {
      method: "PATCH",
      body: JSON.stringify({
        minBasePayUsd: 105000,
        midBasePayUsd: 130000,
        maxBasePayUsd: 155000,
      }),
    });

    await payBandsService.remove("pb-1");
    expect(mockApiFetch).toHaveBeenCalledWith("/pay-bands/pb-1", {
      method: "DELETE",
    });
  });

  it("formats band currency values cleanly", () => {
    expect(formatBandCurrency(125000, "$")).toBe("$125,000");
    expect(formatBandCurrency(9185000.5, "₹")).toBe("₹9,185,000.5");
  });
});
