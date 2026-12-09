import { beforeEach, describe, expect, it, vi } from "vitest";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

import {
  buildDashboardQueryString,
  buildEmployeesBandHref,
  buildEmployeesDrillDownHref,
  fetchDashboardData,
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

  it("builds employees drill-down href merging clicked dimension with active filters", () => {
    expect(
      buildEmployeesDrillDownHref(
        { country: "loc-us" },
        { country: "", department: "ENG", orgLevel: "P3" }
      )
    ).toBe("/employees?department=ENG&level=P3&country=loc-us");

    expect(
      buildEmployeesDrillDownHref(
        { department: "dept-eng" },
        { country: "India", department: "OPS", orgLevel: "P2" }
      )
    ).toBe("/employees?country=India&department=dept-eng&level=P2");

    expect(
      buildEmployeesDrillDownHref(
        { level: "lvl-p4" },
        { country: "India", department: "", orgLevel: "P1" }
      )
    ).toBe("/employees?country=India&level=lvl-p4");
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
      byCountry: [],
      byDepartment: [],
      byOrgLevel: [],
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
});
