import { beforeEach, describe, expect, it, vi } from "vitest";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

import {
  buildDashboardQueryString,
  buildEmployeesBandHref,
  fetchDashboardData,
  formatDashboardChangeTimestamp,
  formatDashboardInteger,
  formatDashboardUsd,
} from "./dashboard.service";

describe("dashboard.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds dashboard query string omitting empty filters", () => {
    expect(buildDashboardQueryString({})).toBe("");
    expect(
      buildDashboardQueryString({
        country: " India ",
        department: "",
        orgLevel: "P3",
      })
    ).toBe("?country=India&orgLevel=P3");
  });

  it("builds employees band href preserving active filters with level param", () => {
    expect(
      buildEmployeesBandHref("below", {
        country: "",
        department: "",
        orgLevel: "",
      })
    ).toBe("/employees?band=below");

    expect(
      buildEmployeesBandHref("above", {
        country: "United States",
        department: "ENG",
        orgLevel: "P4",
      })
    ).toBe(
      "/employees?band=above&country=United+States&department=ENG&level=P4"
    );
  });

  it("calls apiFetch with query string and AbortSignal", async () => {
    const controller = new AbortController();
    const expected = {
      kpis: {
        totalHeadcount: 100,
        salariedHeadcount: 98,
        totalYearlyPayCostUsd: 8000000,
        averageTotalPayUsd: 81632,
        medianTotalPayUsd: 78000,
        belowBandCount: 4,
        aboveBandCount: 2,
        withinBandCount: 92,
      },
      latestChanges: [],
    };
    mockApiFetch.mockResolvedValue(expected);

    const result = await fetchDashboardData(
      { country: "India", department: "ENG", orgLevel: "" },
      controller.signal
    );

    expect(mockApiFetch).toHaveBeenCalledWith(
      "/dashboard?country=India&department=ENG",
      { signal: controller.signal }
    );
    expect(result).toEqual(expected);
  });

  it("formats integers and USD currency without fractional cents", () => {
    expect(formatDashboardInteger(10000)).toBe("10,000");
    expect(formatDashboardUsd(842500000)).toBe("$842,500,000");
    expect(formatDashboardUsd(84250.4)).toBe("$84,250");
  });

  it("formats change timestamps relative to today, yesterday, and earlier dates", () => {
    const now = new Date(2026, 11, 9, 15, 30);
    const todayIso = new Date(2026, 11, 9, 14, 20).toISOString();
    const yesterdayIso = new Date(2026, 11, 8, 11, 5).toISOString();
    const earlierSameYearIso = new Date(2026, 11, 1, 9, 0).toISOString();
    const priorYearIso = new Date(2025, 10, 30, 9, 0).toISOString();

    expect(formatDashboardChangeTimestamp(todayIso, now)).toBe("Today, 14:20");
    expect(formatDashboardChangeTimestamp(yesterdayIso, now)).toBe("Yesterday");
    expect(formatDashboardChangeTimestamp(earlierSameYearIso, now)).toBe(
      "Dec 1"
    );
    expect(formatDashboardChangeTimestamp(priorYearIso, now)).toBe(
      "Nov 30, 2025"
    );
  });
});
