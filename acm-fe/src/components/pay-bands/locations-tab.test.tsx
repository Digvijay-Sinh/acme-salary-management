import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { LocationsTab } from "./locations-tab";

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockRemove = vi.fn();

vi.mock("@/services/locations.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/locations.service")
  >("@/services/locations.service");
  return {
    ...actual,
    locationsService: {
      list: vi.fn(),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
      remove: (...args: unknown[]) => mockRemove(...args),
    },
  };
});

const SAMPLE_CURRENCIES = [
  { code: "INR", name: "Indian Rupee", symbol: "₹", usdExchangeRate: 83.5 },
  { code: "USD", name: "US Dollar", symbol: "$", usdExchangeRate: 1 },
];

const SAMPLE_LOCATIONS = [
  {
    id: "loc-1",
    country: "India",
    payMultiplier: 0.45,
    currencyCode: "INR",
    currency: {
      code: "INR",
      name: "Indian Rupee",
      symbol: "₹",
      usdExchangeRate: 83.5,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("LocationsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders country, tabular-nums pay multiplier, and currency details, and creates a location", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(
      <LocationsTab
        locations={SAMPLE_LOCATIONS}
        currencies={SAMPLE_CURRENCIES}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={vi.fn()}
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByText("India")).toBeInTheDocument();
    const multiplierCell = screen.getByText("0.4500");
    expect(multiplierCell).toHaveClass("tabular-nums");
    expect(screen.getByText("INR (₹)")).toBeInTheDocument();
    expect(screen.getByText("Indian Rupee")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add location/i }));
    await user.click(screen.getByRole("button", { name: /create location/i }));

    expect(await screen.findByText(/country is required/i)).toBeInTheDocument();

    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        'Location for country "India" already exists',
        "LOCATION_CONFLICT"
      )
    );

    await user.type(screen.getByLabelText("Country"), "India");
    await user.clear(screen.getByLabelText("Pay multiplier"));
    await user.type(screen.getByLabelText("Pay multiplier"), "0.45");
    await user.click(screen.getByRole("button", { name: /create location/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Location for country "India" already exists'
    );

    mockCreate.mockResolvedValueOnce({
      ...SAMPLE_LOCATIONS[0],
      id: "loc-2",
      country: "United States",
      payMultiplier: 1,
      currencyCode: "USD",
    });

    await user.clear(screen.getByLabelText("Country"));
    await user.type(screen.getByLabelText("Country"), "United States");
    await user.clear(screen.getByLabelText("Pay multiplier"));
    await user.type(screen.getByLabelText("Pay multiplier"), "1");
    await user.click(screen.getByRole("button", { name: /create location/i }));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenLastCalledWith({
        country: "United States",
        payMultiplier: 1,
        currencyCode: "INR",
      });
      expect(onRefresh).toHaveBeenCalled();
    });
  });

  it("edits a location and surfaces 409 in-use block on delete before succeeding", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValueOnce({
      ...SAMPLE_LOCATIONS[0],
      payMultiplier: 0.5,
    });

    render(
      <LocationsTab
        locations={SAMPLE_LOCATIONS}
        currencies={SAMPLE_CURRENCIES}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={vi.fn()}
        onRefresh={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Edit India" }));
    await user.clear(screen.getByLabelText("Pay multiplier"));
    await user.type(screen.getByLabelText("Pay multiplier"), "0.5");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith("loc-1", {
        country: "India",
        payMultiplier: 0.5,
        currencyCode: "INR",
      });
    });

    await user.click(screen.getByRole("button", { name: "Delete India" }));
    mockRemove.mockRejectedValueOnce(
      new ApiError(
        409,
        'Cannot delete location "India" because it is referenced by 2 employees.',
        "LOCATION_IN_USE"
      )
    );
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Cannot delete location "India" because it is referenced by 2 employees.'
    );

    mockRemove.mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith("loc-1");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
