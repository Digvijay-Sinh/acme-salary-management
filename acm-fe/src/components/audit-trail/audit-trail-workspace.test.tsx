import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_AUDIT_TRAIL_QUERY,
  type AuditTimelineResponse,
  type AuditTrailFiltersResponse,
  type AuditTrailListResponse,
} from "@/services/audit-trail.service";
import { AuditTrailWorkspace } from "./audit-trail-workspace";

const mockReplace = vi.fn();
const mockList = vi.fn();
const mockGetFilters = vi.fn();
const mockGetTimeline = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => "/audit-trail",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/services/audit-trail.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/audit-trail.service")>();
  return {
    ...actual,
    auditTrailService: {
      list: (...args: unknown[]) => mockList(...args),
      getFilters: (...args: unknown[]) => mockGetFilters(...args),
      getTimeline: (...args: unknown[]) => mockGetTimeline(...args),
    },
  };
});

const SAMPLE_LIST: AuditTrailListResponse = {
  items: [
    {
      auditId: "aud-1",
      entityId: "emp-1",
      recordType: "Employee",
      entityName: "Priya Nair",
      action: "SALARY_CHANGE",
      actionLabel: "Salary change",
      changes: [
        {
          field: "basePay",
          label: "Base salary",
          oldValue: "$36,400",
          newValue: "$41,200",
        },
        {
          field: "totalPay",
          label: "Total pay",
          oldValue: "$36,400",
          newValue: "$41,200",
        },
      ],
      changedBy: "hr-1",
      actorName: "Maya Lin",
      actorEmail: "maya.lin@acme.com",
      changedAt: "2026-12-03T14:20:00.000Z",
      oldValues: null,
      newValues: null,
    },
    {
      auditId: "aud-2",
      entityId: "pb-1",
      recordType: "OrgLevelPayBand",
      entityName: "Tech · P3",
      action: "UPDATE",
      actionLabel: "Updated",
      changes: [
        {
          field: "midBasePayUsd",
          label: "Band midpoint (USD)",
          oldValue: "$38,000",
          newValue: "$41,500",
        },
      ],
      changedBy: "hr-2",
      actorName: "Elena Rostova",
      actorEmail: "elena@acme.com",
      changedAt: "2026-12-02T17:40:00.000Z",
      oldValues: null,
      newValues: null,
    },
  ],
  pagination: { page: 1, pageSize: 8, total: 2, totalPages: 1 },
  summary: {
    totalEvents: 18,
    employeeEvents: 9,
    frameworkEvents: 7,
    softDeletes: 2,
  },
};

const SAMPLE_FILTERS: AuditTrailFiltersResponse = {
  actors: [
    { id: "hr-1", fullName: "Maya Lin", email: "maya.lin@acme.com" },
    { id: "hr-2", fullName: "Elena Rostova", email: "elena@acme.com" },
  ],
  entities: [
    { entityId: "emp-1", recordType: "Employee", entityName: "Priya Nair" },
    {
      entityId: "pb-1",
      recordType: "OrgLevelPayBand",
      entityName: "Tech · P3",
    },
  ],
};

const PRIYA_TIMELINE: AuditTimelineResponse = {
  entity: { entityId: "emp-1", recordType: "Employee", entityName: "Priya Nair" },
  events: [SAMPLE_LIST.items[0]],
};

const PAY_BAND_TIMELINE: AuditTimelineResponse = {
  entity: {
    entityId: "pb-1",
    recordType: "OrgLevelPayBand",
    entityName: "Tech · P3",
  },
  events: [SAMPLE_LIST.items[1]],
};

describe("AuditTrailWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockList.mockResolvedValue(SAMPLE_LIST);
    mockGetFilters.mockResolvedValue(SAMPLE_FILTERS);
    mockGetTimeline.mockImplementation(async (_type: string, entityId: string) =>
      entityId === "pb-1" ? PAY_BAND_TIMELINE : PRIYA_TIMELINE
    );
  });

  it("renders summary KPIs, change log diffs with +N more, and auto-loads first entity timeline", async () => {
    render(<AuditTrailWorkspace initialQuery={DEFAULT_AUDIT_TRAIL_QUERY} />);

    await waitFor(() => {
      expect(screen.getByTestId("kpi-total-events")).toHaveTextContent("18");
    });

    expect(screen.getByTestId("kpi-employee-events")).toHaveTextContent("9");
    expect(screen.getByTestId("kpi-framework-events")).toHaveTextContent("7");
    expect(screen.getByTestId("kpi-soft-deletes")).toHaveTextContent("2");

    expect(screen.getByText("+1 more")).toBeInTheDocument();
    expect(screen.getByText("Base salary:")).toBeInTheDocument();

    await waitFor(() => {
      expect(mockGetTimeline).toHaveBeenCalledWith("Employee", "emp-1", "desc");
    });
    expect(
      screen.getByRole("heading", { name: "Priya Nair" })
    ).toBeInTheDocument();
  });

  it("applies entity tab, action, actor, date range, and sort filters", async () => {
    const user = userEvent.setup();
    render(<AuditTrailWorkspace initialQuery={DEFAULT_AUDIT_TRAIL_QUERY} />);

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(1);
    });

    await user.click(screen.getByRole("tab", { name: "Pay scale" }));
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ recordType: "OrgLevelPayBand", page: 1 })
    );

    await user.selectOptions(
      screen.getByLabelText("Filter by action"),
      "SALARY_CHANGE"
    );
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ action: "SALARY_CHANGE", page: 1 })
    );

    await user.selectOptions(screen.getByLabelText("Filter by actor"), "hr-2");
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ changedBy: "hr-2", page: 1 })
    );

    await user.selectOptions(screen.getByLabelText("Filter by time range"), "30");
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ days: "30", page: 1 })
    );

    await user.selectOptions(screen.getByLabelText("Sort audit events"), "entity");
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: "entity", sortOrder: "asc", page: 1 })
    );
  });

  it("updates inspector on row click and toggles Filter table to entity isolation", async () => {
    const user = userEvent.setup();
    render(<AuditTrailWorkspace initialQuery={DEFAULT_AUDIT_TRAIL_QUERY} />);

    await waitFor(() => {
      expect(
        screen.getByRole("row", { name: /Inspect history for Tech · P3/i })
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("row", { name: /Inspect history for Tech · P3/i })
    );

    await waitFor(() => {
      expect(mockGetTimeline).toHaveBeenCalledWith(
        "OrgLevelPayBand",
        "pb-1",
        "desc"
      );
      expect(
        screen.getByRole("heading", { name: "Tech · P3" })
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Filter table to entity" })
    );
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ entityId: "pb-1", page: 1 })
    );

    await user.click(screen.getByRole("button", { name: "Show all entities" }));
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ entityId: null, page: 1 })
    );
  });

  it("renders empty state and resets filters when Reset filters is clicked", async () => {
    const user = userEvent.setup();
    mockList.mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, pageSize: 8, total: 0, totalPages: 1 },
      summary: {
        totalEvents: 0,
        employeeEvents: 0,
        frameworkEvents: 0,
        softDeletes: 0,
      },
    });

    render(<AuditTrailWorkspace initialQuery={DEFAULT_AUDIT_TRAIL_QUERY} />);

    await waitFor(() => {
      expect(
        screen.getByText("No audit events match your filters")
      ).toBeInTheDocument();
    });

    mockList.mockResolvedValueOnce(SAMPLE_LIST);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));

    expect(mockList).toHaveBeenLastCalledWith(DEFAULT_AUDIT_TRAIL_QUERY);
  });

  it("exports filtered audit events to CSV", async () => {
    const user = userEvent.setup();
    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:audit-csv");
    const revokeObjectUrlSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});

    render(<AuditTrailWorkspace initialQuery={DEFAULT_AUDIT_TRAIL_QUERY} />);

    await waitFor(() => {
      expect(screen.getByTestId("kpi-total-events")).toHaveTextContent("18");
    });

    await user.click(screen.getByRole("button", { name: "Export audit log" }));

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText("Exported 2 filtered audit events to CSV.")
    ).toBeInTheDocument();

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it("renders Last salary collapsed by default and expands indented fields on click", async () => {
    const user = userEvent.setup();
    mockGetTimeline.mockResolvedValueOnce({
      entity: { entityId: "emp-1", recordType: "Employee", entityName: "Priya Nair" },
      events: [
        {
          auditId: "aud-left",
          entityId: "emp-1",
          recordType: "Employee",
          entityName: "Priya Nair",
          action: "DELETE",
          actionLabel: "Marked as left",
          changes: [
            {
              field: "status",
              label: "Employment status",
              oldValue: "Active",
              newValue: "Left (Archived)",
            },
            {
              field: "salaryDetails",
              label: "Last salary",
              oldValue: null,
              newValue: {
                basePay: "95000.00",
                bonus: "0.00",
                allowances: "0.00",
                totalPay: "95000.00",
                currencyCode: "AUD",
                currency: { code: "AUD", name: "Australian Dollar" },
                effectiveFrom: "2026-12-08",
                isCurrent: true,
              },
            },
          ],
          changedBy: "hr-1",
          actorName: "Maya Lin",
          actorEmail: "maya.lin@acme.com",
          changedAt: "2026-12-08T18:02:30.000Z",
          oldValues: null,
          newValues: null,
        },
      ],
    });

    render(<AuditTrailWorkspace initialQuery={DEFAULT_AUDIT_TRAIL_QUERY} />);

    const inspector = screen.getByLabelText("Selected entity history");
    const toggle = await within(inspector).findByRole("button", {
      name: /Last salary:\s*95000\.00 AUD/i,
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(inspector).queryByText(/Base salary:/i)).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(within(inspector).getByText(/Base salary:/i)).toBeInTheDocument();
    expect(within(inspector).getByText(/AUD · Australian Dollar/i)).toBeInTheDocument();
    expect(within(inspector).getByText(/Effective from:/i)).toBeInTheDocument();
  });
});
