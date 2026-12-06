import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmployeesPlaceholder } from "./employees-placeholder";

describe("EmployeesPlaceholder", () => {
  it("renders the Employees heading and default placeholder state", () => {
    render(<EmployeesPlaceholder />);

    expect(
      screen.getByRole("heading", { name: "Employees" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/employee directory and compensation records/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/filtering by/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/add employee workflow/i)
    ).not.toBeInTheDocument();
  });

  it("displays active search filter and clear link when search is provided", () => {
    render(<EmployeesPlaceholder search="Elena Rostova" />);

    expect(screen.getByText(/filtering by/i)).toBeInTheDocument();
    expect(screen.getByText("Elena Rostova")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /clear search/i })).toHaveAttribute(
      "href",
      "/employees"
    );
  });

  it("displays add employee placeholder notice when action=add", () => {
    render(<EmployeesPlaceholder action="add" />);

    expect(screen.getByText(/add employee workflow/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /close/i })).toHaveAttribute(
      "href",
      "/employees"
    );
  });
});
