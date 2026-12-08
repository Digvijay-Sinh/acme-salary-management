import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  buildPageTokens,
  EmployeesPaginationFooter,
} from "./employees-pagination-footer";

describe("buildPageTokens", () => {
  it("returns all pages when totalPages <= 5", () => {
    expect(buildPageTokens(1, 3)).toEqual([1, 2, 3]);
    expect(buildPageTokens(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("inserts ellipsis tokens for large page counts", () => {
    expect(buildPageTokens(1, 384)).toEqual([1, 2, "ellipsis-right", 384]);
    expect(buildPageTokens(10, 384)).toEqual([
      1,
      "ellipsis-left",
      9,
      10,
      11,
      "ellipsis-right",
      384,
    ]);
    expect(buildPageTokens(384, 384)).toEqual([1, "ellipsis-left", 383, 384]);
  });
});

describe("EmployeesPaginationFooter", () => {
  it("renders range summary, disables Previous on page 1, and triggers page change on click", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <EmployeesPaginationFooter
        pagination={{ page: 1, pageSize: 25, totalCount: 9582, totalPages: 384 }}
        statusFilter="active"
        onPageChange={onPageChange}
        onPageSizeChange={vi.fn()}
      />
    );

    expect(
      screen.getByText("1–25 of 9,582 active · Page 1 of 384")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole("button", { name: "384" }));
    expect(onPageChange).toHaveBeenCalledWith(384);
  });
});
