import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RoutePlaceholder } from "./route-placeholder";

describe("RoutePlaceholder", () => {
  it("renders heading, subtitle, card title, description, and body", () => {
    render(
      <RoutePlaceholder
        heading="Pay bands"
        subtitle="Manage org levels, job groups, and pay ranges"
        cardTitle="Compensation framework"
        cardDescription="Band configuration placeholder"
        body="Pay bands management will appear here."
      />
    );

    expect(
      screen.getByRole("heading", { name: "Pay bands" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Manage org levels, job groups, and pay ranges")
    ).toBeInTheDocument();
    expect(screen.getByText("Compensation framework")).toBeInTheDocument();
    expect(
      screen.getByText("Band configuration placeholder")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Pay bands management will appear here.")
    ).toBeInTheDocument();
  });
});
