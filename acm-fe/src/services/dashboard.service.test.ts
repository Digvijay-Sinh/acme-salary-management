import { beforeEach, describe, expect, it, vi } from "vitest";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

import {
  buildDashboardQueryString,
  buildEmployeesBandHref,
  computeBandThirdPercentages,
  buildEmployeesDrillDownHref,
  computeHistogramBars,
  computePayMixSlices,
  DONUT_CIRCUMFERENCE,
  fetchDashboardData,
  formatCompactUsd,
  formatDashboardChangeTimestamp,
  formatDashboardInteger,
  formatDashboardUsd,
  formatSignedDashboardUsd,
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
    expect(
      buildEmployeesBandHref("within", {
        country: "India",
        department: "ENG",
        orgLevel: "P3",
      })
    ).toBe("/employees?band=within&country=India&department=ENG&level=P3");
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
      latestChanges: [],
      bandThirds: {
        bottomCount: 22,
        middleCount: 50,
        topCount: 20,
        totalWithinCount: 92,
      },
      recentSalaryChanges: {
        changeCount: 12,
        netCostDeltaUsd: 145000,
        windowDays: 30,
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

  it("formats signed USD deltas for positive, negative, and zero values", () => {
    expect(formatSignedDashboardUsd(1842000)).toBe("+$1,842,000");
    expect(formatSignedDashboardUsd(-120000)).toBe("-$120,000");
    expect(formatSignedDashboardUsd(0)).toBe("$0");
    expect(formatSignedDashboardUsd(-0.2)).toBe("$0");
  });

  it("computes band third percentages and handles zero within-band count", () => {
    expect(
      computeBandThirdPercentages({
        bottomCount: 24,
        middleCount: 54,
        topCount: 22,
        totalWithinCount: 100,
      })
    ).toEqual({ bottomPct: 24, middlePct: 54, topPct: 22 });

    expect(
      computeBandThirdPercentages({
        bottomCount: 1,
        middleCount: 1,
        topCount: 1,
        totalWithinCount: 3,
      })
    ).toEqual({ bottomPct: 33, middlePct: 33, topPct: 34 });

    expect(
      computeBandThirdPercentages({
        bottomCount: 0,
        middleCount: 0,
        topCount: 0,
        totalWithinCount: 0,
      })
    ).toEqual({ bottomPct: 0, middlePct: 0, topPct: 0 });

    // Edge case: topCount === 0 where naive rounding of halves could exceed 100%
    expect(
      computeBandThirdPercentages({
        bottomCount: 1,
        middleCount: 1,
        topCount: 0,
        totalWithinCount: 2,
      })
    ).toEqual({ bottomPct: 50, middlePct: 50, topPct: 0 });

    expect(
      computeBandThirdPercentages({
        bottomCount: 2,
        middleCount: 2,
        topCount: 0,
        totalWithinCount: 3,
      })
    ).toEqual({ bottomPct: 67, middlePct: 33, topPct: 0 });
  });

  it("formats compact USD for donut center display", () => {
    expect(formatCompactUsd(842500000)).toBe("$842.5M");
    expect(formatCompactUsd(84250)).toBe("$84.3K");
    expect(formatCompactUsd(500)).toBe("$500");
    expect(formatCompactUsd(0)).toBe("$0");
  });

  it("computes PayMix SVG slices with percentages, dash offsets, and tooltips", () => {
    const slices = computePayMixSlices({
      basePayUsd: 690850000,
      bonusUsd: 92675000,
      allowancesUsd: 58975000,
      totalPayUsd: 842500000,
    });

    expect(slices).toHaveLength(3);
    expect(slices[0]).toMatchObject({
      key: "base",
      label: "Base salary",
      amountUsd: 690850000,
      percentage: 82,
      dashOffset: 0,
      tooltipText: "Base salary: $690,850,000 (82%)",
    });
    expect(slices[1]).toMatchObject({
      key: "bonus",
      label: "Bonus",
      amountUsd: 92675000,
      percentage: 11,
      tooltipText: "Bonus: $92,675,000 (11%)",
    });
    expect(slices[2]).toMatchObject({
      key: "allowances",
      label: "Allowances",
      amountUsd: 58975000,
      percentage: 7,
      tooltipText: "Allowances: $58,975,000 (7%)",
    });

    const totalDash = slices.reduce((sum, s) => sum + s.dashLength, 0);
    expect(totalDash).toBeCloseTo(DONUT_CIRCUMFERENCE, 2);
    expect(slices[1].dashOffset).toBeCloseTo(-slices[0].dashLength, 2);
    expect(slices[2].dashOffset).toBeCloseTo(
      -(slices[0].dashLength + slices[1].dashLength),
      2
    );

    const zeroSlices = computePayMixSlices({
      basePayUsd: 0,
      bonusUsd: 0,
      allowancesUsd: 0,
      totalPayUsd: 0,
    });
    expect(zeroSlices.every((s) => s.percentage === 0 && s.dashLength === 0)).toBe(
      true
    );
  });

  it("computes histogram bar heights with 10% min for non-zero and 4% for zero", () => {
    const bars = computeHistogramBars([
      { key: "under_40k", label: "<$40k", minUsd: 0, maxUsd: 39999.99, count: 0 },
      { key: "40k_65k", label: "$40–65k", minUsd: 40000, maxUsd: 64999.99, count: 1 },
      { key: "65k_90k", label: "$65–90k", minUsd: 65000, maxUsd: 89999.99, count: 100 },
    ]);

    expect(bars).toEqual([
      {
        key: "under_40k",
        label: "<$40k",
        count: 0,
        heightPercent: 4,
        tooltipText: "<$40k: 0 employees",
      },
      {
        key: "40k_65k",
        label: "$40–65k",
        count: 1,
        heightPercent: 10,
        tooltipText: "$40–65k: 1 employees",
      },
      {
        key: "65k_90k",
        label: "$65–90k",
        count: 100,
        heightPercent: 100,
        tooltipText: "$65–90k: 100 employees",
      },
    ]);
  });
});
