import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmployeesListWorkspace } from "./employees-list-workspace";
import {
  DEFAULT_DIRECTORY_QUERY,
  type Employee,
  type EmployeeDirectoryResponse,
} from "@/services/employees.service";

const mockRefresh = vi.fn();
const mockReplace = vi.fn();
const mockMarkAsLeft = vi.fn();
const mockListDirectory = vi.fn();
const mockExportExcel = vi.fn();
const mockTriggerBlobDownload = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
    replace: mockReplace,
  }),
  usePathname: () => "/employees",
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/services/employees.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/employees.service")>();
  return {
    ...actual,
    employeesService: {
      ...actual.employeesService,
      markAsLeft: (...args: unknown[]) => mockMarkAsLeft(...args),
      listDirectory: (...args: unknown[]) => mockListDirectory(...args),
    },
    employeeExcelService: {
      ...actual.employeeExcelService,
      exportExcel: (...args: unknown[]) => mockExportExcel(...args),
    },
    triggerBlobDownload: (...args: unknown[]) =>
      mockTriggerBlobDownload(...args),
  };
});

const ACTIVE_EMPLOYEE: Employee = {
  id: "emp-1",
  employeeCode: "ACM-4821",
  fullName: "Elena Rostova",
  email: "elena.rostova@acme.com",
  jobTitle: "Senior Backend Engineer",
  departmentId: "dept-1",
  orgLevelId: "ol-1",
  jobGroupId: "jg-1",
  locationId: "loc-1",
  status: "ACTIVE",
  joinedAt: "2026-01-15",
  leftAt: null,
  department: { id: "dept-1", code: "ENG", name: "Engineering" },
  orgLevel: { id: "ol-1", code: "IC4", name: "Senior Engineer", rankOrder: 4 },
  jobGroup: { id: "jg-1", code: "ENG", name: "Engineering" },
  location: {
    id: "loc-1",
    country: "Germany",
    payMultiplier: 1,
    currencyCode: "EUR",
    currency: { code: "EUR", name: "Euro", symbol: "€", usdExchangeRate: 0.92 },
  },
  currentSalary: {
    id: "sal-1",
    currencyCode: "EUR",
    basePay: 80000,
    bonus: 6000,
    allowances: 3500,
    totalPay: 89500,
    isCurrent: true,
    effectiveFrom: "2026-01-15",
    effectiveTo: null,
    createdAt: "2026-01-15",
    updatedAt: "2026-01-15",
  },
  localPayBand: { localMin: 73600, localMid: 87400, localMax: 101200 },
  bandStatus: "WITHIN",
  bandThird: "BOTTOM",
  createdAt: "2026-01-15",
  updatedAt: "2026-01-15",
};

function makeDirectoryResponse(
  overrides: Partial<EmployeeDirectoryResponse> = {}
): EmployeeDirectoryResponse {
  return {
    employees: [ACTIVE_EMPLOYEE],
    pagination: {
      page: 1,
      pageSize: 25,
      totalCount: 1,
      totalPages: 1,
    },
    summary: {
      activeCount: 1,
      leftCount: 0,
      bandCounts: { all: 1, within: 1, below: 0, above: 0 },
    },
    ...overrides,
  };
}

describe("EmployeesListWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it("renders employee rows with band status and active status chips", () => {
    render(<EmployeesListWorkspace initialEmployees={[ACTIVE_EMPLOYEE]} />);

    expect(screen.getByText("Elena Rostova")).toBeInTheDocument();
    expect(
      screen.getByText(/ACM-4821 · Senior Backend Engineer/)
    ).toBeInTheDocument();
    expect(screen.getByText("Within band")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View or edit Elena Rostova" })
    ).toHaveAttribute("href", "/employees/emp-1");
  });

  it("opens Mark employee as left? modal and updates row to Left on confirm", async () => {
    const user = userEvent.setup();
    mockMarkAsLeft.mockResolvedValue({
      ...ACTIVE_EMPLOYEE,
      status: "LEFT",
      leftAt: "2026-12-08",
    });

    render(<EmployeesListWorkspace initialEmployees={[ACTIVE_EMPLOYEE]} />);

    await user.click(
      screen.getByRole("button", { name: "Mark Elena Rostova as left" })
    );

    expect(
      screen.getByRole("heading", { name: "Mark employee as left?" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mark as left" }));

    expect(mockMarkAsLeft).toHaveBeenCalledWith("emp-1");
    expect(await screen.findByText("Left")).toBeInTheDocument();
  });

  it("initializes from URL params, updates URL & resets page to 1 on band pill click", async () => {
    const user = userEvent.setup();
    mockSearchParams = new URLSearchParams("band=below&country=Germany&page=2");
    mockListDirectory.mockResolvedValue(
      makeDirectoryResponse({
        pagination: { page: 1, pageSize: 25, totalCount: 50, totalPages: 2 },
        summary: {
          activeCount: 50,
          leftCount: 2,
          bandCounts: { all: 50, within: 40, below: 8, above: 2 },
        },
      })
    );

    render(
      <EmployeesListWorkspace
        initialData={makeDirectoryResponse({
          pagination: { page: 2, pageSize: 25, totalCount: 50, totalPages: 2 },
          summary: {
            activeCount: 50,
            leftCount: 2,
            bandCounts: { all: 50, within: 40, below: 8, above: 2 },
          },
        })}
      />
    );

    expect(screen.getByText(/26–50 of 50 active · Page 2 of 2/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Below band \(8\)/i })
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(
      screen.getByRole("button", { name: /Within band \(40\)/i })
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        "/employees?country=Germany&band=within",
        { scroll: false }
      );
      expect(mockListDirectory).toHaveBeenCalledWith(
        expect.objectContaining({
          country: "Germany",
          band: "within",
          page: 1,
        }),
        expect.any(AbortSignal)
      );
    });
  });

  it("navigates pages via pagination controls and clears filters from empty state", async () => {
    const user = userEvent.setup();
    mockListDirectory.mockResolvedValue(
      makeDirectoryResponse({
        employees: [],
        pagination: { page: 2, pageSize: 25, totalCount: 0, totalPages: 0 },
        summary: {
          activeCount: 0,
          leftCount: 0,
          bandCounts: { all: 0, within: 0, below: 0, above: 0 },
        },
      })
    );

    render(
      <EmployeesListWorkspace
        initialQuery={{ ...DEFAULT_DIRECTORY_QUERY, country: "Germany" }}
        initialData={makeDirectoryResponse({
          pagination: { page: 1, pageSize: 25, totalCount: 60, totalPages: 3 },
        })}
      />
    );

    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        "/employees?country=Germany&page=2",
        { scroll: false }
      );
    });

    expect(await screen.findByText("No employees found")).toBeInTheDocument();
    const clearButtons = screen.getAllByRole("button", { name: "Clear filters" });
    expect(clearButtons.length).toBeGreaterThanOrEqual(1);

    mockListDirectory.mockResolvedValueOnce(makeDirectoryResponse());
    await user.click(clearButtons[clearButtons.length - 1]);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/employees", { scroll: false });
      expect(mockListDirectory).toHaveBeenLastCalledWith(
        DEFAULT_DIRECTORY_QUERY,
        expect.any(AbortSignal)
      );
    });
  });

  it("sorts by clickable column header and updates URL", async () => {
    const user = userEvent.setup();
    mockListDirectory.mockResolvedValue(makeDirectoryResponse());

    render(<EmployeesListWorkspace initialData={makeDirectoryResponse()} />);

    await user.click(screen.getByRole("button", { name: "Yearly salary" }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        "/employees?sortBy=salary&sortOrder=asc",
        { scroll: false }
      );
      expect(mockListDirectory).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: "salary", sortOrder: "asc", page: 1 }),
        expect.any(AbortSignal)
      );
    });
  });

  it("renders Bulk import Excel, Export filtered, and Export all buttons and triggers exports", async () => {
    const user = userEvent.setup();
    const filteredBlob = new Blob(["filtered"]);
    const allBlob = new Blob(["all"]);
    mockExportExcel
      .mockResolvedValueOnce({
        blob: filteredBlob,
        filename: "acme-employees-filtered.xlsx",
      })
      .mockResolvedValueOnce({
        blob: allBlob,
        filename: "acme-employees-all.xlsx",
      });

    render(
      <EmployeesListWorkspace
        initialQuery={{ ...DEFAULT_DIRECTORY_QUERY, country: "Germany" }}
        initialData={makeDirectoryResponse()}
      />
    );

    const importBtn = screen.getByRole("button", { name: "Bulk import Excel" });
    const exportFilteredBtn = screen.getByRole("button", {
      name: "Export filtered",
    });
    const exportAllBtn = screen.getByRole("button", { name: "Export all" });

    expect(importBtn).toBeInTheDocument();
    expect(exportFilteredBtn).toBeInTheDocument();
    expect(exportAllBtn).toBeInTheDocument();

    await user.click(exportFilteredBtn);
    await waitFor(() => {
      expect(mockExportExcel).toHaveBeenCalledWith(
        "filtered",
        expect.objectContaining({ country: "Germany" })
      );
      expect(mockTriggerBlobDownload).toHaveBeenCalledWith(
        filteredBlob,
        "acme-employees-filtered.xlsx"
      );
    });

    await user.click(exportAllBtn);
    await waitFor(() => {
      expect(mockExportExcel).toHaveBeenCalledWith(
        "all",
        expect.objectContaining({ country: "Germany" })
      );
      expect(mockTriggerBlobDownload).toHaveBeenCalledWith(
        allBlob,
        "acme-employees-all.xlsx"
      );
    });

    await user.click(importBtn);
    expect(
      screen.getByRole("heading", { name: "Bulk import from Excel" })
    ).toBeInTheDocument();
  });
});
