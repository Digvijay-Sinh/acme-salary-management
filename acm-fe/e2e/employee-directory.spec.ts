import { expect, test } from "@playwright/test";

test.describe("Employee Directory at Scale", () => {
  test("filters, searches, sorts, paginates, syncs URL state, and supports deep-linking", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Work email").fill("hr.manager@acme.com");
    await page.getByLabel("Password", { exact: true }).fill("AcmeHr2026!");
    await page.getByRole("button", { name: "Sign in to workspace" }).click();
    await page.waitForURL("**/dashboard");

    await page.goto("/employees");
    await expect(page.getByRole("heading", { name: "Employees" })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(25);
    await expect(page.locator("footer")).toContainText("1–25 of");

    // 1. Pay band quick-filter pill updates URL and rows
    const belowPill = page.getByRole("button", { name: /Below band/i });
    await belowPill.click();
    await page.waitForURL("**/employees?band=below");
    await expect(belowPill).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("tbody tr").first()).toContainText("Below band");

    // 2. Search input filters and syncs URL
    await page
      .getByPlaceholder("Search name, ID (ACM-4821), or role...")
      .fill("ACM-10001");
    await page.waitForURL("**/employees?search=ACM-10001&band=below");

    // 3. Clear filters resets URL and restores active directory
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await page.waitForURL("**/employees");
    await expect(page.locator("tbody tr")).toHaveCount(25);

    // 4. Sorting & Pagination update URL and page range
    await page.getByRole("button", { name: "Yearly salary" }).click();
    await page.waitForURL("**/employees?sortBy=salary&sortOrder=asc");

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.waitForURL("**/employees?sortBy=salary&sortOrder=asc&page=2");
    await expect(page.locator("footer")).toContainText("26–50 of");

    // 5. Deep-linked URL initializes controls and survives reload
    await page.goto("/employees?band=below&country=Germany");
    await expect(
      page.getByRole("button", { name: /Below band/i })
    ).toHaveAttribute("aria-pressed", "true");

    const rows = page.locator("tbody tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < Math.min(count, 5); i++) {
      await expect(rows.nth(i)).toContainText("Germany");
      await expect(rows.nth(i)).toContainText("Below band");
    }

    await page.reload();
    await expect(
      page.getByRole("button", { name: /Below band/i })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(rows.first()).toContainText("Germany");
  });
});
