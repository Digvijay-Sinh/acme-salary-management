import { beforeEach, describe, expect, it, vi } from "vitest";
import { currenciesService } from "./currencies.service";
import { locationSchema, locationsService } from "./locations.service";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe("currenciesService & locationsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches currencies from GET /currencies", async () => {
    mockApiFetch.mockResolvedValue({
      currencies: [{ code: "USD", name: "US Dollar", symbol: "$", usdExchangeRate: 1 }],
    });

    const result = await currenciesService.list();

    expect(mockApiFetch).toHaveBeenCalledWith("/currencies", { method: "GET" });
    expect(result).toHaveLength(1);
  });

  it("validates locationSchema payMultiplier up to 4 decimals and normalizes currencyCode", () => {
    const parsed = locationSchema.parse({
      country: " India ",
      payMultiplier: 0.4525,
      currencyCode: " inr ",
    });
    expect(parsed).toEqual({
      country: "India",
      payMultiplier: 0.4525,
      currencyCode: "INR",
    });

    const invalid = locationSchema.safeParse({
      country: "India",
      payMultiplier: 0.45251,
      currencyCode: "INR",
    });
    expect(invalid.success).toBe(false);
  });

  it("calls locations CRUD endpoints", async () => {
    mockApiFetch.mockResolvedValue({ locations: [] });
    await locationsService.list("India");
    expect(mockApiFetch).toHaveBeenCalledWith("/locations?search=India", {
      method: "GET",
    });

    mockApiFetch.mockResolvedValue({
      location: { id: "loc-1", country: "India", payMultiplier: 0.45, currencyCode: "INR" },
    });
    await locationsService.create({
      country: "India",
      payMultiplier: 0.45,
      currencyCode: "INR",
    });
    expect(mockApiFetch).toHaveBeenCalledWith("/locations", {
      method: "POST",
      body: JSON.stringify({
        country: "India",
        payMultiplier: 0.45,
        currencyCode: "INR",
      }),
    });

    await locationsService.update("loc-1", { payMultiplier: 0.5 });
    expect(mockApiFetch).toHaveBeenCalledWith("/locations/loc-1", {
      method: "PATCH",
      body: JSON.stringify({ payMultiplier: 0.5 }),
    });

    await locationsService.remove("loc-1");
    expect(mockApiFetch).toHaveBeenCalledWith("/locations/loc-1", {
      method: "DELETE",
    });
  });
});
