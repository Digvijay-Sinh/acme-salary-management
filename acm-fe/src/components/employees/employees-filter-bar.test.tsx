import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_DIRECTORY_QUERY } from "@/services/employees.service";
import { EmployeesFilterBar } from "./employees-filter-bar";

describe("EmployeesFilterBar", () => {
  const baseProps = {
    query: DEFAULT_DIRECTORY_QUERY,
    searchValue: "",
    countries: [
      {
        id: "loc-1",
        country: "Germany",
        payMultiplier: 0.88,
        currencyCode: "EUR",
        currency: { code: "EUR", name: "Euro", symbol: "€", usdExchangeRate: 0.92 },
        createdAt: "",
        updatedAt: "",
      },
    ],
    departments: [
      { id: "dept-1", code: "ENG", name: "Engineering", createdAt: "", updatedAt: "" },
    ],
    orgLevels: [
      { id: "ol-1", code: "L4", name: "Senior", rankOrder: 4, createdAt: "", updatedAt: "" },
    ],
    bandCounts: { all: 100, within: 90, below: 6, above: 4 },
    onSearchChange: vi.fn(),
    onCountryChange: vi.fn(),
    onDepartmentChange: vi.fn(),
    onLevelChange: vi.fn(),
    onStatusChange: vi.fn(),
    onBandChange: vi.fn(),
    onClearFilters: vi.fn(),
  };

  it("renders search input, pay band pills with live counts, and Clear filters button", async () => {
    const user = userEvent.setup();
    render(<EmployeesFilterBar {...baseProps} />);

    expect(
      screen.getByPlaceholderText("Search name, ID (ACM-4821), or role...")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "All (100)" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Below band (6)" })
    ).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: "Below band (6)" }));
    expect(baseProps.onBandChange).toHaveBeenCalledWith("below");

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(baseProps.onClearFilters).toHaveBeenCalledTimes(1);
  });

  it("forwards typed search input to onSearchChange", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(<EmployeesFilterBar {...baseProps} onSearchChange={onSearchChange} />);

    await user.type(screen.getByLabelText("Search employees"), "Elena");
    expect(onSearchChange).toHaveBeenCalled();
  });
});
