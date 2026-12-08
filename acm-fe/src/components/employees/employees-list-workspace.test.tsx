import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmployeesListWorkspace } from "./employees-list-workspace";
import type { Employee } from "@/services/employees.service";

const mockRefresh = vi.fn();
const mockMarkAsLeft = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
  }),
}));

vi.mock("@/services/employees.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/employees.service")>();
  return {
    ...actual,
    employeesService: {
      ...actual.employeesService,
      markAsLeft: (...args: unknown[]) => mockMarkAsLeft(...args),
    },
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

describe("EmployeesListWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders employee rows with band status and active status chips", () => {
    render(<EmployeesListWorkspace initialEmployees={[ACTIVE_EMPLOYEE]} />);

    expect(screen.getByText("Elena Rostova")).toBeInTheDocument();
    expect(screen.getByText(/ACM-4821 · Senior Backend Engineer/)).toBeInTheDocument();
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
    expect(
      screen.getByText(/All salary history and audit records are preserved/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mark as left" }));

    expect(mockMarkAsLeft).toHaveBeenCalledWith("emp-1");
    expect(await screen.findByText("Left")).toBeInTheDocument();
  });
});
