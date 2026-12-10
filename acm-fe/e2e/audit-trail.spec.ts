import { expect, test } from "@playwright/test";

test.describe("Audit Trail & Record Timeline Inspector", () => {
  test("tracks employee create, salary change, and mark-as-left in the table and right-hand timeline inspector", async ({
    page,
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const employeeCode = `ACM-AUD-${suffix}`;
    const fullName = `Audit Employee ${suffix}`;
    const email = `audit.emp.${suffix}@acme.com`;

    await page.goto("/sign-in");
    await page.getByLabel("Work email").fill("hr.manager@acme.com");
    await page.getByLabel("Password", { exact: true }).fill("AcmeHr2026!");
    await page.getByRole("button", { name: "Sign in to workspace" }).click();
    await page.waitForURL("**/dashboard");

    // 1. Create employee
    await page.getByRole("link", { name: /add employee/i }).click();
    await page.waitForURL("**/employees/new");

    const main = page.locator("main");
    await main.getByLabel("Employee ID").fill(employeeCode);
    await main.getByLabel("Full name").fill(fullName);
    await page.getByRole("textbox", { name: "Work email" }).fill(email);
    await main.getByLabel("Job title").fill("Staff Engineer");
    await main.getByLabel("Base salary (yearly)").fill("80000");
    await main.getByRole("button", { name: /save employee/i }).click();
    await page.waitForURL(/\/employees\/[0-9a-f-]+$/);

    // 2. Update salary
    await page
      .getByRole("spinbutton", { name: "Base salary (yearly)" })
      .fill("95000");
    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(
      page.getByText(/Employee record updated and logged to audit trail/i)
    ).toBeVisible();

    // 3. Mark employee as left
    await page.getByRole("button", { name: /mark as left/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Mark as left" })
      .click();
    await expect(page.getByText(/Left · /)).toBeVisible();

    // 4. Open Audit Trail and search for the employee
    await page.getByRole("link", { name: "Audit trail" }).click();
    await page.waitForURL("**/audit-trail");

    await expect(
      page.getByRole("heading", { name: "Audit trail" })
    ).toBeVisible();
    await expect(page.getByTestId("kpi-total-events")).toBeVisible();

    const searchInput = page.getByPlaceholder(
      "Search entity, ID, field, old/new value, or actor..."
    );
    await searchInput.fill(fullName);

    // Verify lifecycle audit rows appear in the table
    const table = page.getByRole("table");
    const firstMatchingRow = table
      .getByRole("row", { name: new RegExp(`Inspect history for ${fullName}`) })
      .first();
    await expect(firstMatchingRow).toBeVisible();
    await expect(
      table.getByText("Marked as left", { exact: true }).first()
    ).toBeVisible();
    await expect(
      table.getByText("Salary change", { exact: true }).first()
    ).toBeVisible();

    // 5. Select row and verify right-hand Record Timeline Inspector
    await firstMatchingRow.click();

    const inspector = page.getByLabel("Selected entity history");
    await expect(
      inspector.getByRole("heading", { name: fullName })
    ).toBeVisible();
    await expect(inspector.getByText(/\d+ recorded changes/)).toBeVisible();

    const timelineList = inspector.locator("ol");
    await expect(
      timelineList.getByText("Marked as left", { exact: true })
    ).toBeVisible();
    await expect(
      timelineList.getByText("Salary change", { exact: true }).first()
    ).toBeVisible();
    await expect(
      timelineList.getByText("Created", { exact: true })
    ).toBeVisible();
    await expect(timelineList.getByText(/95000/).first()).toBeVisible();
    await expect(timelineList.getByText(/By Maya Lin/).first()).toBeVisible();

    // 6. Verify Filter table to entity isolation toggle
    const isolateResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/audit-trail") &&
        res.url().includes("entityId=") &&
        res.status() === 200
    );
    await inspector
      .getByRole("button", { name: "Filter table to entity" })
      .click();
    await isolateResPromise;
    await page.waitForURL(/entityId=/);
    await expect(
      page.getByRole("button", { name: /Entity: .* \(Clear\)/ })
    ).toBeVisible();
    await expect(
      inspector.getByRole("button", { name: "Show all entities" })
    ).toBeVisible();

    const showAllResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/audit-trail") &&
        !res.url().includes("entityId=") &&
        res.status() === 200
    );
    await inspector.getByRole("button", { name: "Show all entities" }).click();
    await showAllResPromise;
    await expect(
      page.getByRole("button", { name: /Entity: .* \(Clear\)/ })
    ).not.toBeVisible();
  });

  test("tracks master-data audits (Job Group create & update) and filters by entity tab", async ({
    page,
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const code = `JG${suffix}`;
    const initialName = `Audit Group ${suffix}`;
    const updatedName = `Audit Group Updated ${suffix}`;

    await page.goto("/sign-in");
    await page.getByLabel("Work email").fill("hr.manager@acme.com");
    await page.getByLabel("Password", { exact: true }).fill("AcmeHr2026!");
    await page.getByRole("button", { name: "Sign in to workspace" }).click();
    await page.waitForURL("**/dashboard");

    // 1. Create and update a Job Group on /pay-bands
    await page.getByRole("link", { name: "Pay bands" }).click();
    await page.waitForURL("**/pay-bands");

    await page.getByRole("tab", { name: "Job groups" }).click();
    await page.getByRole("button", { name: "Add job group" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Code").fill(code);
    await dialog.getByLabel("Name").fill(initialName);
    await dialog.getByRole("button", { name: /save|create/i }).click();
    await expect(page.getByText(initialName)).toBeVisible();

    const jgRow = page.getByRole("row", { name: new RegExp(initialName) });
    await jgRow.getByRole("button", { name: /edit/i }).click();
    const editDialog = page.getByRole("dialog");
    await editDialog.getByLabel("Name").fill(updatedName);
    await editDialog.getByRole("button", { name: /save|update/i }).click();
    await expect(page.getByText(updatedName)).toBeVisible();

    // 2. Navigate to Audit Trail and filter by Job group tab
    await page.getByRole("link", { name: "Audit trail" }).click();
    await page.waitForURL("**/audit-trail");

    await page.getByRole("tab", { name: "Job group" }).click();
    const searchInput = page.getByPlaceholder(
      "Search entity, ID, field, old/new value, or actor..."
    );
    await searchInput.fill(updatedName);

    const matchingRow = page
      .getByRole("row", { name: new RegExp(`Inspect history for ${updatedName}`) })
      .first();
    await expect(matchingRow).toBeVisible();
    await matchingRow.click();

    // 3. Verify right-hand inspector shows both Updated and Created with old -> new diff
    const inspector = page.getByLabel("Selected entity history");
    await expect(
      inspector.getByRole("heading", { name: updatedName })
    ).toBeVisible();
    await expect(inspector.getByText("2 recorded changes")).toBeVisible();

    const timelineList = inspector.locator("ol");
    await expect(
      timelineList.getByText("Updated", { exact: true })
    ).toBeVisible();
    await expect(
      timelineList.getByText("Created", { exact: true })
    ).toBeVisible();
    await expect(timelineList.getByText(initialName).first()).toBeVisible();
    await expect(timelineList.getByText(updatedName).first()).toBeVisible();

    // 4. Reset filters
    await page.getByRole("button", { name: "Reset all filters" }).click();
    await expect(searchInput).toHaveValue("");
  });
});
