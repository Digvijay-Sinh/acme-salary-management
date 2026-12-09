import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardContent } from "./dashboard-content";
import type { DashboardData } from "@/services/dashboard.service";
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
});
