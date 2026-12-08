import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  EmployeeLifecycleForm,
  type EmployeeMastersData,
} from "./employee-lifecycle-form";
import type { Employee } from "@/services/employees.service";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: { id: "hr-1", fullName: "Maya Lin", email: "maya.lin@acme.com" },
  }),
}));

vi.mock("@/services/employees.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/employees.service")>();
  return {
    ...actual,
    employeesService: {
      ...actual.employeesService,
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  };
});

const MASTERS: EmployeeMastersData = {
  departments: [
    {
      id: "dept-1",
      code: "PROD",
      name: "Product",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  orgLevels: [
    {
      id: "ol-1",
      code: "P3",
      name: "Senior Specialist",
      rankOrder: 3,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  jobGroups: [
    {
      id: "jg-1",
      code: "PROD",
      name: "Product & Design",
      description: null,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  locations: [
    {
      id: "loc-1",
      country: "Germany",
      payMultiplier: 1,
      currencyCode: "EUR",
      currency: {
        code: "EUR",
        name: "Euro",
        symbol: "€",
        usdExchangeRate: 0.92,
      },
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  currencies: [
    {
      code: "EUR",
      name: "Euro",
      symbol: "€",
      usdExchangeRate: 0.92,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  payBands: [
    {
      id: "pb-1",
      orgLevelId: "ol-1",
      jobGroupId: "jg-1",
      // Local EUR band: min 73,600, mid 87,400, max 101,200
      minBasePayUsd: 80000,
      midBasePayUsd: 95000,
      maxBasePayUsd: 110000,
      orgLevel: { id: "ol-1", code: "P3", name: "Senior Specialist", rankOrder: 3 },
      jobGroup: { id: "jg-1", code: "PROD", name: "Product & Design" },
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
};

describe("EmployeeLifecycleForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates Total yearly pay, Pay band check status, and USD reporting value live as salary changes", async () => {
    const user = userEvent.setup();
    render(<EmployeeLifecycleForm masters={MASTERS} />);

    const baseInput = screen.getByLabelText("Base salary (yearly)");
    const bonusInput = screen.getByLabelText("Annual bonus");

    await user.clear(baseInput);
    await user.type(baseInput, "80000");
    await user.clear(bonusInput);
    await user.type(bonusInput, "12000");

    expect(screen.getByTestId("total-yearly-pay")).toHaveTextContent("€92,000");
    expect(screen.getByText("Within band")).toBeInTheDocument();
    expect(screen.getByTestId("usd-reporting-value")).toHaveTextContent(
      "$100,000"
    );

    await user.clear(baseInput);
    await user.type(baseInput, "50000");
    expect(screen.getByText("Below band")).toBeInTheDocument();

    await user.clear(baseInput);
    await user.type(baseInput, "120000");
    expect(screen.getByText("Above band")).toBeInTheDocument();
  });

  it("shows neutral unconfigured-band state when no pay band exists", () => {
    render(
      <EmployeeLifecycleForm masters={{ ...MASTERS, payBands: [] }} />
    );

    expect(screen.getByText("No band configured")).toBeInTheDocument();
    expect(
      screen.getByText(/No pay band configured for this level & job group/i)
    ).toBeInTheDocument();
  });

  it("shows validation errors when submitting empty required fields", async () => {
    const user = userEvent.setup();
    render(<EmployeeLifecycleForm masters={MASTERS} />);

    await user.click(screen.getByRole("button", { name: /save employee/i }));

    expect(screen.getByText("Employee ID is required.")).toBeInTheDocument();
    expect(screen.getByText("Full name is required.")).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("renders read-only view with Left badge and hides Save/Mark-as-left actions for LEFT employees", () => {
    const leftEmployee: Employee = {
      id: "emp-1",
      employeeCode: "ACM-8842",
      fullName: "Clara Lindqvist",
      email: "clara@acme.com",
      jobTitle: "Senior Designer",
      departmentId: "dept-1",
      orgLevelId: "ol-1",
      jobGroupId: "jg-1",
      locationId: "loc-1",
      status: "LEFT",
      joinedAt: "2026-01-01",
      leftAt: "2026-12-08",
      department: { id: "dept-1", code: "PROD", name: "Product" },
      orgLevel: { id: "ol-1", code: "P3", name: "Senior Specialist", rankOrder: 3 },
      jobGroup: { id: "jg-1", code: "PROD", name: "Product & Design" },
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
        bonus: 8000,
        allowances: 4000,
        totalPay: 92000,
        isCurrent: true,
        effectiveFrom: "2026-01-01",
        effectiveTo: null,
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01",
      },
      localPayBand: { localMin: 73600, localMid: 87400, localMax: 101200 },
      bandStatus: "WITHIN",
      bandThird: "BOTTOM",
      salaryHistory: [],
      createdAt: "2026-01-01",
      updatedAt: "2026-12-08",
    };

    render(<EmployeeLifecycleForm employee={leftEmployee} masters={MASTERS} />);

    expect(screen.getByText("Left · 2026-12-08")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /save changes/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark as left/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeDisabled();
  });
});
