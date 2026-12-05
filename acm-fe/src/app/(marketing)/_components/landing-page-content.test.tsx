import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LandingPageContent } from "./landing-page-content";

describe("LandingPageContent", () => {
  it("routes all sign-in and trial CTAs to /sign-in", () => {
    render(<LandingPageContent />);

    const authLinkNames = [
      "Sign in",
      "Start trial",
      "Start 14-day SaaS trial",
      "Start 14-day free trial",
      "HR Manager Sign In",
    ];

    for (const name of authLinkNames) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", "/sign-in");
    }
  });
});
