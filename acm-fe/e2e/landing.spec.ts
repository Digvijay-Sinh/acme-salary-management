import { expect, test } from "@playwright/test";

test.describe("Landing page", () => {
  test("renders hero, interactive compare card, AI copilot, and pricing", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: "One source of truth for every salary, in every country.",
      })
    ).toBeVisible();

    // Hero compare card defaults to ACME Pay (Validated)
    await expect(page.getByText("VALIDATED · 10,000 ROWS READY")).toBeVisible();

    // Switch to Excel (Broken)
    await page.getByRole("tab", { name: "Excel (Broken)" }).click();
    await expect(
      page.getByText("3 BLOCKING ERRORS · IMPORT HALTED")
    ).toBeVisible();

    // Switch AI Copilot query
    await page
      .getByRole("tab", {
        name: "“What does it cost to bring 314 outliers to band min?”",
      })
      .click();
    await expect(
      page.getByText("Global Band Floor Alignment · All 314 Outliers")
    ).toBeVisible();

    // Pricing card is visible
    await expect(page.getByText("ACME Pay SaaS")).toBeVisible();
  });

  test("routes all sign-in and 14-day trial CTAs to /sign-in", async ({
    page,
  }) => {
    const authCtaNames = [
      "Sign in",
      "Start trial",
      "Start 14-day SaaS trial",
      "Start 14-day free trial",
      "HR Manager Sign In",
    ];

    for (const ctaName of authCtaNames) {
      await page.goto("/");
      await page.getByRole("link", { name: ctaName, exact: true }).click();
      await page.waitForURL("**/sign-in");
      await expect(
        page.getByRole("heading", { name: "Sign in" })
      ).toBeVisible();
    }
  });
});
