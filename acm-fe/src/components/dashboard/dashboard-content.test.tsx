import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardContent } from "./dashboard-content";
import {
  EMPTY_DASHBOARD_DATA,
  type DashboardData,
} from "@/services/dashboard.service";
import type { Department } from "@/services/departments.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";

const mockFetchDashboardData = vi.fn();

vi.mock("@/services/dashboard.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/dashboard.service")
  >("@/services/dashboard.service");
  return {
    ...actual,
    fetchDashboardData: (...args: unknown[]) => mockFetchDashboardData(...args),
  };
});

const INITIAL_DATA: DashboardData = {
  kpis: {
    totalHeadcount: 10000,
    salariedHeadcount: 9950,
    totalYearlyPayCostUsd: 842500000,
    averageTotalPayUsd: 84250,
    medianTotalPayUsd: 76400,
    belowBandCount: 312,
    aboveBandCount: 184,
    withinBandCount: 9454,
  },
  latestChanges: [
    {
      auditId: "aud-1",
      entityId: "emp-1",
      entityName: "Priya Nair",
      action: "SALARY_CHANGE",
      summary: "Base salary: $36,400 → $41,200",
      changedAt: "2026-12-01T14:20:00.000Z",
      changedByName: "Maya Lin",
    },
    {
      auditId: "aud-2",
      entityId: "emp-2",
      entityName: "Kenji Sato",
      action: "UPDATE",
      summary: "Org level: P2 · Mid → P3 · Senior",
      changedAt: "2026-11-30T09:00:00.000Z",
      changedByName: "Maya Lin",
    },
  ],
  bandThirds: {
    bottomCount: 2269,
    middleCount: 5105,
    topCount: 2080,
    totalWithinCount: 9454,
  },
  recentSalaryChanges: {
    changeCount: 142,
    netCostDeltaUsd: 1842000,
    windowDays: 30,
  },
  payMix: {
    basePayUsd: 690850000,
    bonusUsd: 92675000,
    allowancesUsd: 58975000,
    totalPayUsd: 842500000,
  },
  salarySpread: [
    { key: "under_40k", label: "<$40k", minUsd: 0, maxUsd: 39999.99, count: 820 },
    { key: "40k_65k", label: "$40–65k", minUsd: 40000, maxUsd: 64999.99, count: 2450 },
    { key: "65k_90k", label: "$65–90k", minUsd: 65000, maxUsd: 89999.99, count: 3120 },
    { key: "90k_120k", label: "$90–120k", minUsd: 90000, maxUsd: 119999.99, count: 2140 },
    { key: "120k_160k", label: "$120–160k", minUsd: 120000, maxUsd: 159999.99, count: 1040 },
    { key: "160k_plus", label: "$160k+", minUsd: 160000, maxUsd: null, count: 380 },
  ],
  byCountry: [
    {
      locationId: "loc-1",
      country: "United States",
      headcount: 4500,
      averagePayUsd: 132000,
      totalPayUsd: 594000000,
    },
    {
      locationId: "loc-2",
      country: "India",
      headcount: 5450,
      averagePayUsd: 45596,
      totalPayUsd: 248500000,
    },
  ],
  byDepartment: [
    {
      departmentId: "dept-1",
      departmentCode: "ENG",
      departmentName: "Engineering",
      headcount: 5200,
      averagePayUsd: 112000,
      totalPayUsd: 582400000,
    },
    {
      departmentId: "dept-2",
      departmentCode: "OPS",
      departmentName: "Operations",
      headcount: 4750,
      averagePayUsd: 54758,
      totalPayUsd: 260100000,
    },
  ],
  byOrgLevel: [
    {
      orgLevelId: "lvl-1",
      orgLevelCode: "P1",
      orgLevelName: "Associate",
      rankOrder: 1,
      headcount: 3000,
      averagePayUsd: 52000,
      totalPayUsd: 156000000,
    },
    {
      orgLevelId: "lvl-2",
      orgLevelCode: "P3",
      orgLevelName: "Senior",
      rankOrder: 3,
      headcount: 6950,
      averagePayUsd: 98777,
      totalPayUsd: 686500000,
    },
  ],
};

const COUNTRIES: Location[] = [
  {
    id: "loc-1",
    country: "United States",
    currencyCode: "USD",
    payMultiplier: 1,
    currency: { code: "USD", name: "US Dollar", symbol: "$", usdExchangeRate: 1 },
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "loc-2",
    country: "India",
    currencyCode: "INR",
    payMultiplier: 0.4,
    currency: { code: "INR", name: "Indian Rupee", symbol: "₹", usdExchangeRate: 83.5 },
    createdAt: "",
    updatedAt: "",
  },
];

const DEPARTMENTS: Department[] = [
  { id: "dept-1", code: "ENG", name: "Engineering", createdAt: "", updatedAt: "" },
  { id: "dept-2", code: "OPS", name: "Operations", createdAt: "", updatedAt: "" },
];

const ORG_LEVELS: OrgLevel[] = [
  {
    id: "lvl-1",
    code: "P1",
    name: "Associate",
    rankOrder: 1,
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "lvl-2",
    code: "P3",
    name: "Senior",
    rankOrder: 3,
    createdAt: "",
    updatedAt: "",
  },
];

async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  triggerLabel: string,
  optionText: string
) {
  await user.click(screen.getByRole("combobox", { name: triggerLabel }));
  const option = await screen.findByRole("option", { name: optionText });
  await user.click(option);
}

describe("DashboardContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders heading, filters, and all 5 KPI cards", () => {
    render(
      <DashboardContent
        initialData={INITIAL_DATA}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(
      screen.getByRole("heading", { name: "How we pay people" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "All cards and charts reflect the active filters below, reported in USD."
      )
    ).toBeInTheDocument();

    expect(screen.getByText("10,000")).toBeInTheDocument();
    expect(screen.getByText("$842,500,000")).toBeInTheDocument();
    expect(screen.getByText("$84,250")).toBeInTheDocument();
    expect(screen.getByText("$76,400")).toBeInTheDocument();
    expect(screen.getByText("312")).toBeInTheDocument();
    expect(screen.getByText("184")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /Below band/i })
    ).toHaveAttribute("href", "/employees?band=below");
    expect(
      screen.getByRole("link", { name: /Above band/i })
    ).toHaveAttribute("href", "/employees?band=above");

    expect(
      screen.getByRole("heading", { name: "Latest changes" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all" })).toHaveAttribute(
      "href",
      "/audit-trail"
    );
    expect(screen.getByRole("columnheader", { name: "Who" })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "What changed" })
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "When" })).toBeInTheDocument();
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
    expect(
      screen.getByText("Base salary: $36,400 → $41,200")
    ).toBeInTheDocument();
    expect(screen.getByText("Kenji Sato")).toBeInTheDocument();
    expect(
      screen.getByText("Org level: P2 · Mid → P3 · Senior")
    ).toBeInTheDocument();

    expect(screen.getByText("Pay inside band")).toBeInTheDocument();
    expect(screen.getByText("Bottom third: 24%")).toBeInTheDocument();
    expect(screen.getByText("Middle third: 54%")).toBeInTheDocument();
    expect(screen.getByText("Top third: 22%")).toBeInTheDocument();

    const bottomSegment = screen.getByRole("link", {
      name: "Bottom third: 2,269 people (24%)",
    });
    expect(bottomSegment).toHaveAttribute("href", "/employees?band=within");
    expect(bottomSegment).toHaveClass("bg-orange");
    expect(bottomSegment).toHaveStyle({ width: "24%" });

    const middleSegment = screen.getByRole("link", {
      name: "Middle third: 5,105 people (54%)",
    });
    expect(middleSegment).toHaveAttribute("href", "/employees?band=within");
    expect(middleSegment).toHaveClass("bg-green");
    expect(middleSegment).toHaveStyle({ width: "54%" });

    const topSegment = screen.getByRole("link", {
      name: "Top third: 2,080 people (22%)",
    });
    expect(topSegment).toHaveAttribute("href", "/employees?band=within");
    expect(topSegment).toHaveClass("bg-purple");
    expect(topSegment).toHaveStyle({ width: "22%" });

    expect(
      screen.getByText("Recent salary changes (last 30 days)")
    ).toBeInTheDocument();
    expect(screen.getByText("+$1,842,000")).toHaveClass("text-green-ink");
    expect(screen.getByText("142 changes in last 30 days")).toBeInTheDocument();

    expect(screen.getByText("Pay by country")).toBeInTheDocument();
    expect(screen.getByText("Pay by department")).toBeInTheDocument();
    expect(screen.getByText("Pay by level")).toBeInTheDocument();

    const usLink = screen.getByRole("link", { name: /United States/i });
    expect(usLink).toHaveAttribute("href", "/employees?country=loc-1");
    expect(usLink).toHaveAttribute(
      "title",
      "United States — 4,500 people · Total $594,000,000"
    );

    const engLink = screen.getByRole("link", { name: /Engineering/i });
    expect(engLink).toHaveAttribute("href", "/employees?department=dept-1");
    expect(engLink).toHaveAttribute(
      "title",
      "Engineering — 5,200 people · Total $582,400,000"
    );

    const p1Link = screen.getByRole("link", { name: "P1" });
    expect(p1Link).toHaveAttribute("href", "/employees?level=lvl-1");
    expect(p1Link).toHaveAttribute(
      "title",
      "P1 · Associate — Avg $52,000 · 3,000 people"
    );
  });

  it("shows hover tooltip on pay inside band segments", async () => {
    const user = userEvent.setup();

    render(
      <DashboardContent
        initialData={INITIAL_DATA}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    const middleSegment = screen.getByRole("link", {
      name: "Middle third: 5,105 people (54%)",
    });
    await user.hover(middleSegment);

    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Middle third: 5,105 people (54%)"
    );

    await user.unhover(middleSegment);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("renders negative salary delta and zero-state cleanly", () => {
    const zeroAndNegativeData: DashboardData = {
      ...EMPTY_DASHBOARD_DATA,
      recentSalaryChanges: {
        changeCount: 2,
        netCostDeltaUsd: -120000,
        windowDays: 30,
      },
    };

    const { unmount } = render(
      <DashboardContent
        initialData={zeroAndNegativeData}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(screen.getByText("Bottom third: 0%")).toBeInTheDocument();
    expect(screen.getByText("Middle third: 0%")).toBeInTheDocument();
    expect(screen.getByText("Top third: 0%")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Bottom third: 0 people (0%)" })
    ).toHaveStyle({ width: "0%" });
    expect(screen.getByText("-$120,000")).toHaveClass("text-orange-ink");
    expect(screen.getByText("2 changes in last 30 days")).toBeInTheDocument();

    unmount();

    const { container } = render(
      <DashboardContent
        initialData={{
          ...zeroAndNegativeData,
          recentSalaryChanges: {
            changeCount: 0,
            netCostDeltaUsd: 0,
            windowDays: 30,
          },
        }}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(container.querySelector("#kpi-recent-cost")).toHaveTextContent("$0");
    expect(screen.getByText("0 changes in last 30 days")).toBeInTheDocument();
  });

  it("refetches dashboard metrics when filters change, preserves links, and resets filters", async () => {
    const user = userEvent.setup();

    mockFetchDashboardData.mockResolvedValue({
      kpis: {
        totalHeadcount: 420,
        salariedHeadcount: 418,
        totalYearlyPayCostUsd: 35000000,
        averageTotalPayUsd: 83732,
        medianTotalPayUsd: 81000,
        belowBandCount: 14,
        aboveBandCount: 9,
        withinBandCount: 395,
      },
      latestChanges: [
        {
          auditId: "aud-9",
          entityId: "emp-9",
          entityName: "Aarav Mehta",
          action: "SALARY_CHANGE",
          summary: "Annual bonus: $6,500 → $9,800",
          changedAt: "2026-12-01T10:00:00.000Z",
          changedByName: "Maya Lin",
        },
      ],
      bandThirds: {
        bottomCount: 99,
        middleCount: 197,
        topCount: 99,
        totalWithinCount: 395,
      },
      recentSalaryChanges: {
        changeCount: 8,
        netCostDeltaUsd: 64000,
        windowDays: 30,
      },
      payMix: {
        basePayUsd: 28000000,
        bonusUsd: 4200000,
        allowancesUsd: 2800000,
        totalPayUsd: 35000000,
      },
      salarySpread: [
        { key: "under_40k", label: "<$40k", minUsd: 0, maxUsd: 39999.99, count: 20 },
        { key: "40k_65k", label: "$40–65k", minUsd: 40000, maxUsd: 64999.99, count: 95 },
        { key: "65k_90k", label: "$65–90k", minUsd: 65000, maxUsd: 89999.99, count: 160 },
        { key: "90k_120k", label: "$90–120k", minUsd: 90000, maxUsd: 119999.99, count: 98 },
        { key: "120k_160k", label: "$120–160k", minUsd: 120000, maxUsd: 159999.99, count: 35 },
        { key: "160k_plus", label: "$160k+", minUsd: 160000, maxUsd: null, count: 10 },
      ],
      byCountry: [
        {
          locationId: "loc-2",
          country: "India",
          headcount: 418,
          averagePayUsd: 83732,
          totalPayUsd: 35000000,
        },
      ],
      byDepartment: [
        {
          departmentId: "dept-1",
          departmentCode: "ENG",
          departmentName: "Engineering",
          headcount: 418,
          averagePayUsd: 83732,
          totalPayUsd: 35000000,
        },
      ],
      byOrgLevel: [
        {
          orgLevelId: "lvl-2",
          orgLevelCode: "P3",
          orgLevelName: "Senior",
          rankOrder: 3,
          headcount: 418,
          averagePayUsd: 83732,
          totalPayUsd: 35000000,
        },
      ],
    });

    render(
      <DashboardContent
        initialData={INITIAL_DATA}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    await selectOption(user, "Filter by country", "India");
    await selectOption(user, "Filter by department", "Engineering");
    await selectOption(user, "Filter by level", "P3 · Senior");

    await waitFor(() => {
      expect(mockFetchDashboardData).toHaveBeenLastCalledWith(
        { country: "India", department: "ENG", orgLevel: "P3" },
        expect.any(AbortSignal)
      );
    });

    expect(await screen.findByText("420")).toBeInTheDocument();
    expect(screen.getByText("$35,000,000")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("Aarav Mehta")).toBeInTheDocument();
    expect(
      screen.getByText("Annual bonus: $6,500 → $9,800")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /Below band/i })
    ).toHaveAttribute(
      "href",
      "/employees?band=below&country=India&department=ENG&level=P3"
    );
    expect(
      screen.getByRole("link", { name: /Above band/i })
    ).toHaveAttribute(
      "href",
      "/employees?band=above&country=India&department=ENG&level=P3"
    );
    expect(
      screen.getByRole("link", { name: /Bottom third: 99 people/i })
    ).toHaveAttribute(
      "href",
      "/employees?band=within&country=India&department=ENG&level=P3"
    );
    expect(screen.getByText("+$64,000")).toBeInTheDocument();
    expect(screen.getByText("8 changes in last 30 days")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /India/i })).toHaveAttribute(
      "href",
      "/employees?country=loc-2&department=ENG&level=P3"
    );
    expect(screen.getByRole("link", { name: /Engineering/i })).toHaveAttribute(
      "href",
      "/employees?country=India&department=dept-1&level=P3"
    );
    expect(screen.getByRole("link", { name: "P3" })).toHaveAttribute(
      "href",
      "/employees?country=India&department=ENG&level=lvl-2"
    );

    mockFetchDashboardData.mockResolvedValue(INITIAL_DATA);
    await user.click(screen.getByRole("button", { name: "Reset" }));

    await waitFor(() => {
      expect(mockFetchDashboardData).toHaveBeenLastCalledWith(
        { country: "", department: "", orgLevel: "" },
        expect.any(AbortSignal)
      );
    });

    expect(await screen.findByText("10,000")).toBeInTheDocument();
  });

  it("aborts stale in-flight request when a new filter is selected", async () => {
    const user = userEvent.setup();
    const signals: AbortSignal[] = [];

    mockFetchDashboardData.mockImplementation(
      (_filters: unknown, signal: AbortSignal) => {
        signals.push(signal);
        return new Promise(() => {
          // Intentionally unresolved for first request
        });
      }
    );

    render(
      <DashboardContent
        initialData={INITIAL_DATA}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    await selectOption(user, "Filter by country", "India");
    await selectOption(user, "Filter by department", "Engineering");

    expect(signals).toHaveLength(2);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
  });

  it("displays an alert banner when fetching fails with a non-abort error", async () => {
    const user = userEvent.setup();
    mockFetchDashboardData.mockRejectedValue(new Error("Network error"));

    render(
      <DashboardContent
        initialData={INITIAL_DATA}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    await selectOption(user, "Filter by country", "India");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to load dashboard metrics."
    );
  });

  it("renders 'No recent changes' empty state when latestChanges is empty", () => {
    render(
      <DashboardContent
        initialData={{ ...INITIAL_DATA, latestChanges: [] }}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(screen.getByText("No recent changes")).toBeInTheDocument();
    expect(
      screen.getByText("No employee or salary updates match the active filters.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders No data empty state in each breakdown card when datasets are empty", () => {
    render(
      <DashboardContent
        initialData={{
          ...INITIAL_DATA,
          byCountry: [],
          byDepartment: [],
          byOrgLevel: [],
        }}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(screen.getAllByText("No data")).toHaveLength(3);
  });

  it("renders Pay mix donut, legend, Salary spread histogram, and hover tooltips", async () => {
    const user = userEvent.setup();

    render(
      <DashboardContent
        initialData={INITIAL_DATA}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(screen.getByRole("heading", { name: "Pay mix" })).toBeInTheDocument();
    expect(screen.getByText("$842.5M")).toBeInTheDocument();
    expect(screen.getByText("82% ($690,850,000)")).toBeInTheDocument();
    expect(screen.getByText("11% ($92,675,000)")).toBeInTheDocument();
    expect(screen.getByText("7% ($58,975,000)")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Salary spread" })
    ).toBeInTheDocument();
    expect(screen.getByText("<$40k")).toBeInTheDocument();
    expect(screen.getByText("$40–65k")).toBeInTheDocument();
    expect(screen.getByText("$65–90k")).toBeInTheDocument();
    expect(screen.getByText("$90–120k")).toBeInTheDocument();
    expect(screen.getByText("$120–160k")).toBeInTheDocument();
    expect(screen.getByText("$160k+")).toBeInTheDocument();

    const baseSlice = screen.getByLabelText("Base salary: $690,850,000 (82%)");
    await user.hover(baseSlice);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Base salary: $690,850,000 (82%)"
    );

    const midBar = screen.getByRole("button", {
      name: "$65–90k: 3,120 employees",
    });
    await user.hover(midBar);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "$65–90k: 3,120 employees"
    );
  });

  it("renders No data empty state in Row 2 and Row 3 cards when salariedHeadcount is 0 and breakdowns are empty", () => {
    render(
      <DashboardContent
        initialData={{
          ...EMPTY_DASHBOARD_DATA,
          kpis: {
            ...EMPTY_DASHBOARD_DATA.kpis,
            totalHeadcount: 5,
            salariedHeadcount: 0,
          },
        }}
        countries={COUNTRIES}
        departments={DEPARTMENTS}
        orgLevels={ORG_LEVELS}
      />
    );

    expect(screen.getAllByText("No data")).toHaveLength(5);
  });
});
