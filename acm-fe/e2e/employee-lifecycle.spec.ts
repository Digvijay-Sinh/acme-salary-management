import { expect, test } from "@playwright/test";

test.describe("Single Employee Lifecycle", () => {
  test("creates an employee with live pay band check, edits compensation, and marks as left", async ({
    page,
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const employeeCode = `ACM-${suffix}`;
    const fullName = `Clara Lindqvist ${suffix}`;
    const email = `clara.${suffix}@acme.com`;

    await page.goto("/sign-in");
    await page.getByLabel("Work email").fill("hr.manager@acme.com");
    await page.getByLabel("Password", { exact: true }).fill("AcmeHr2026!");
    await page.getByRole("button", { name: "Sign in to workspace" }).click();
    await page.waitForURL("**/dashboard");

    await page.getByRole("link", { name: /add employee/i }).click();
    await page.waitForURL("**/employees/new");

    const main = page.locator("main");
    await expect(main.getByRole("heading", { name: "Add employee" })).toBeVisible();

    await main.getByLabel("Employee ID").fill(employeeCode);
    await main.getByLabel("Full name").fill(fullName);
    await page.getByRole("textbox", { name: "Work email" }).fill(email);
    await main.getByLabel("Job title").fill("Senior Product Designer");

    await main.getByRole("combobox", { name: "Job group" }).click();
    await page
      .getByRole("option")
      .filter({ hasNotText: /^E2EJ/ })
      .first()
      .click();

    const baseInput = main.getByRole("spinbutton", {
      name: "Base salary (yearly)",
    });
    await baseInput.fill("80000");
    await main.getByRole("spinbutton", { name: "Annual bonus" }).fill("8000");
    await main.getByRole("spinbutton", { name: "Allowances" }).fill("5000");

    await expect(main.getByTestId("total-yearly-pay")).toBeVisible();
    await expect(main.getByTestId("usd-reporting-value")).toBeVisible();

    await main.getByRole("button", { name: /save employee/i }).click();
    await page.waitForURL(/\/employees\/[0-9a-f-]+$/);

    await expect(main.getByRole("heading", { name: fullName })).toBeVisible();
    await expect(main.getByText("Salary history")).toBeVisible();

    await page
      .getByRole("spinbutton", { name: "Base salary (yearly)" })
      .fill("95000");
    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(
      page.getByText(/Employee record updated and logged to audit trail/i)
    ).toBeVisible();

    await page.getByRole("button", { name: /mark as left/i }).click();
    await expect(
      page.getByRole("heading", { name: "Mark employee as left?" })
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Mark as left" })
      .click();

    await expect(page.getByText(/Left · /)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /save changes/i })
    ).not.toBeVisible();
  });
});
