import { expect, test, type Page } from "@playwright/test";

const HR_EMAIL = process.env.E2E_HR_EMAIL ?? "hr.manager@acme.com";
const HR_PASSWORD = process.env.E2E_HR_PASSWORD ?? "AcmeHr2026!";

async function signInAsHrManager(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel("Work email").fill(HR_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(HR_PASSWORD);
  await page.getByRole("button", { name: "Sign in to workspace" }).click();
  await page.waitForURL("**/dashboard");
  await expect(
    page.getByRole("navigation", { name: "Primary" })
  ).toBeVisible();
}

async function assertConfirmBeforeDelete(
  page: Page,
  row: ReturnType<Page["getByRole"]>,
  dialogTitle: string,
  identifier: string,
  expectedDialogText = identifier
) {
  await row.getByRole("button", { name: `Delete ${identifier}` }).click();
  const deleteDialog = page.getByRole("dialog", { name: dialogTitle });
  await expect(deleteDialog).toBeVisible();
  await expect(deleteDialog).toContainText(expectedDialogText);
  await deleteDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(deleteDialog).toBeHidden();
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: `Delete ${identifier}` }).click();
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByRole("button", { name: "Confirm delete" }).click();
  await expect(deleteDialog).toBeHidden();
  await expect(row).toHaveCount(0);
}

test.describe("Compensation Masters E2E", () => {
  test("signs in, navigates via app shell to /pay-bands, switches URL-synced tabs, and performs CRUD across Org Levels, Job Groups, and Locations", async ({
    page,
  }) => {
    const runId = Date.now().toString().slice(-6);

    await signInAsHrManager(page);

    // Navigate via the persistent top app shell to /pay-bands
    await page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("link", { name: "Pay bands" })
      .click();
    await page.waitForURL("**/pay-bands**");

    await expect(
      page.getByRole("heading", { name: "Pay bands & compensation masters" })
    ).toBeVisible();

    const payBandsTab = page.getByRole("tab", { name: "Pay bands" });
    const orgLevelsTab = page.getByRole("tab", { name: "Org levels" });
    const jobGroupsTab = page.getByRole("tab", { name: "Job groups" });
    const locationsTab = page.getByRole("tab", { name: "Locations" });

    // Verify tab switching updates URL-synced state and persists across reload
    await expect(orgLevelsTab).toHaveAttribute("aria-selected", "true");

    await payBandsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=pay-bands/);
    await expect(payBandsTab).toHaveAttribute("aria-selected", "true");

    await jobGroupsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=job-groups/);
    await expect(jobGroupsTab).toHaveAttribute("aria-selected", "true");

    await locationsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=locations/);
    await expect(locationsTab).toHaveAttribute("aria-selected", "true");

    await page.reload();
    await expect(page).toHaveURL(/\/pay-bands\?tab=locations/);
    await expect(locationsTab).toHaveAttribute("aria-selected", "true");

    await orgLevelsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=org-levels/);
    await expect(orgLevelsTab).toHaveAttribute("aria-selected", "true");

    // 1. Org Levels CRUD
    const orgCode = `E2EL${runId}`;
    const orgName = `E2E Level ${runId}`;
    const orgUpdatedName = `E2E Level Updated ${runId}`;

    await page.getByRole("button", { name: "Add org level" }).click();
    const orgDialog = page.getByRole("dialog", { name: "Add org level" });
    await expect(orgDialog).toBeVisible();
    await orgDialog.getByLabel("Code").fill(orgCode);
    await orgDialog.getByLabel("Name").fill(orgName);
    await orgDialog.getByLabel("Rank order").fill("99");
    await orgDialog.getByRole("button", { name: "Create org level" }).click();
    await expect(orgDialog).toBeHidden();

    const orgRow = page.getByRole("row", { name: new RegExp(orgCode) });
    await expect(orgRow).toBeVisible();
    await expect(orgRow).toContainText(orgName);

    await orgRow.getByRole("button", { name: `Edit ${orgCode}` }).click();
    const editOrgDialog = page.getByRole("dialog", { name: "Edit org level" });
    await expect(editOrgDialog).toBeVisible();
    await editOrgDialog.getByLabel("Name").fill(orgUpdatedName);
    await editOrgDialog.getByLabel("Rank order").fill("100");
    await editOrgDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(editOrgDialog).toBeHidden();
    await expect(orgRow).toContainText(orgUpdatedName);
    await expect(orgRow).toContainText("100");

    await assertConfirmBeforeDelete(page, orgRow, "Delete org level", orgCode);

    // 2. Job Groups CRUD
    await jobGroupsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=job-groups/);

    const jgCode = `E2EJ${runId}`;
    const jgName = `E2E Group ${runId}`;
    const jgUpdatedName = `E2E Group Updated ${runId}`;

    await page.getByRole("button", { name: "Add job group" }).click();
    const jgDialog = page.getByRole("dialog", { name: "Add job group" });
    await expect(jgDialog).toBeVisible();
    await jgDialog.getByLabel("Code").fill(jgCode);
    await jgDialog.getByLabel("Name").fill(jgName);
    await jgDialog.getByLabel("Description").fill("Created by Playwright E2E");
    await jgDialog.getByRole("button", { name: "Create job group" }).click();
    await expect(jgDialog).toBeHidden();

    const jgRow = page.getByRole("row", { name: new RegExp(jgCode) });
    await expect(jgRow).toBeVisible();
    await expect(jgRow).toContainText(jgName);

    await jgRow.getByRole("button", { name: `Edit ${jgCode}` }).click();
    const editJgDialog = page.getByRole("dialog", { name: "Edit job group" });
    await expect(editJgDialog).toBeVisible();
    await editJgDialog.getByLabel("Name").fill(jgUpdatedName);
    await editJgDialog
      .getByLabel("Description")
      .fill("Updated by Playwright E2E");
    await editJgDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(editJgDialog).toBeHidden();
    await expect(jgRow).toContainText(jgUpdatedName);

    await assertConfirmBeforeDelete(page, jgRow, "Delete job group", jgCode);

    // 3. Locations CRUD
    await locationsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=locations/);

    const locCountry = `E2E Land ${runId}`;

    await page.getByRole("button", { name: "Add location" }).click();
    const locDialog = page.getByRole("dialog", { name: "Add location" });
    await expect(locDialog).toBeVisible();
    await locDialog.getByLabel("Country").fill(locCountry);
    await locDialog.getByLabel("Pay multiplier").fill("1.25");
    await locDialog.getByRole("combobox", { name: "Currency" }).click();
    await page.getByRole("option", { name: /USD/i }).click();
    await locDialog.getByRole("button", { name: "Create location" }).click();
    await expect(locDialog).toBeHidden();

    const locRow = page.getByRole("row", { name: new RegExp(locCountry) });
    await expect(locRow).toBeVisible();
    await expect(locRow).toContainText("1.2500");
    await expect(locRow).toContainText("USD");

    await locRow.getByRole("button", { name: `Edit ${locCountry}` }).click();
    const editLocDialog = page.getByRole("dialog", { name: "Edit location" });
    await expect(editLocDialog).toBeVisible();
    await editLocDialog.getByLabel("Pay multiplier").fill("1.35");
    await editLocDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(editLocDialog).toBeHidden();
    await expect(locRow).toContainText("1.3500");

    await assertConfirmBeforeDelete(
      page,
      locRow,
      "Delete location",
      locCountry
    );
  });

  test("manages Pay Bands CRUD, live Scale & multiplier preview, and Location preview", async ({
    page,
  }) => {
    const runId = Date.now().toString().slice(-6);
    const orgCode = `PBL${runId}`;
    const jgCode = `PBG${runId}`;
    const locCountry = `PB Land ${runId}`;

    await signInAsHrManager(page);
    await page.goto("/pay-bands");

    // Seed temporary Org Level, Job Group, and Location
    await page.getByRole("button", { name: "Add org level" }).click();
    const orgDialog = page.getByRole("dialog", { name: "Add org level" });
    await orgDialog.getByLabel("Code").fill(orgCode);
    await orgDialog.getByLabel("Name").fill(`PB Level ${runId}`);
    await orgDialog.getByLabel("Rank order").fill("98");
    await orgDialog.getByRole("button", { name: "Create org level" }).click();
    await expect(orgDialog).toBeHidden();

    await page.getByRole("tab", { name: "Job groups" }).click();
    await page.getByRole("button", { name: "Add job group" }).click();
    const jgDialog = page.getByRole("dialog", { name: "Add job group" });
    await jgDialog.getByLabel("Code").fill(jgCode);
    await jgDialog.getByLabel("Name").fill(`PB Group ${runId}`);
    await jgDialog.getByRole("button", { name: "Create job group" }).click();
    await expect(jgDialog).toBeHidden();

    await page.getByRole("tab", { name: "Locations" }).click();
    await page.getByRole("button", { name: "Add location" }).click();
    const locDialog = page.getByRole("dialog", { name: "Add location" });
    await locDialog.getByLabel("Country").fill(locCountry);
    await locDialog.getByLabel("Pay multiplier").fill("0.80");
    await locDialog.getByRole("combobox", { name: "Currency" }).click();
    await page.getByRole("option", { name: /USD/i }).click();
    await locDialog.getByRole("button", { name: "Create location" }).click();
    await expect(locDialog).toBeHidden();

    // Switch to Pay bands tab
    const payBandsTab = page.getByRole("tab", { name: "Pay bands" });
    await payBandsTab.click();
    await expect(page).toHaveURL(/\/pay-bands\?tab=pay-bands/);

    // Create Pay Scale with live Scale & multiplier preview
    await page.getByRole("button", { name: "Add pay scale" }).click();
    const addDialog = page.getByRole("dialog", { name: "Add pay scale" });
    await expect(addDialog).toBeVisible();

    await addDialog.getByRole("combobox", { name: /Org level/i }).click();
    await page.getByRole("option", { name: new RegExp(orgCode) }).click();
    await addDialog.getByRole("combobox", { name: /Job group/i }).click();
    await page.getByRole("option", { name: new RegExp(jgCode) }).click();

    await addDialog.getByLabel("Minimum (USD)").fill("100000");
    await addDialog.getByLabel("Midpoint (USD)").fill("125000");
    await addDialog.getByLabel("Maximum (USD)").fill("150000");

    await expect(
      addDialog.getByTestId("preview-spread-badge")
    ).toHaveText("50% spread");

    await addDialog.getByRole("button", { name: "Save pay scale" }).click();
    await expect(addDialog).toBeHidden();

    const payBandRow = page.getByRole("row", {
      name: new RegExp(`${orgCode}.*${jgCode}`),
    });
    await expect(payBandRow).toBeVisible();
    await expect(payBandRow).toContainText("$100,000 · $125,000 · $150,000");

    // Switch Location preview selector in toolbar
    await page.getByRole("combobox", { name: "Preview location" }).click();
    await page.getByRole("option", { name: new RegExp(locCountry) }).click();
    await expect(payBandRow).toContainText("$80,000");
    await expect(payBandRow).toContainText("$100,000");
    await expect(payBandRow).toContainText("$120,000");

    // Search and filter by Org level & Job group
    await page.getByLabel("Search pay scales").fill(orgCode);
    await expect(payBandRow).toBeVisible();
    await page.getByRole("combobox", { name: "Filter by org level" }).click();
    await page.getByRole("option", { name: new RegExp(orgCode) }).click();
    await page.getByRole("combobox", { name: "Filter by job group" }).click();
    await page.getByRole("option", { name: new RegExp(jgCode) }).click();
    await expect(payBandRow).toBeVisible();

    // Edit Pay Scale (Org level & Job group locked)
    await payBandRow
      .getByRole("button", { name: `Edit ${orgCode} ${jgCode}` })
      .click();
    const editDialog = page.getByRole("dialog", { name: "Edit pay scale" });
    await expect(
      editDialog.getByRole("combobox", { name: /Org level/i })
    ).toBeDisabled();
    await expect(
      editDialog.getByRole("combobox", { name: /Job group/i })
    ).toBeDisabled();
    await editDialog.getByLabel("Midpoint (USD)").fill("130000");
    await editDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(editDialog).toBeHidden();
    await expect(payBandRow).toContainText("$100,000 · $130,000 · $150,000");

    // Delete Pay Scale with confirmation
    await assertConfirmBeforeDelete(
      page,
      payBandRow,
      "Delete pay scale",
      `${orgCode} ${jgCode}`,
      `${orgCode} · PB Group ${runId}`
    );

    // Clean up temporary masters
    await page.getByRole("tab", { name: "Locations" }).click();
    await assertConfirmBeforeDelete(
      page,
      page.getByRole("row", { name: new RegExp(locCountry) }),
      "Delete location",
      locCountry
    );
    await page.getByRole("tab", { name: "Job groups" }).click();
    await assertConfirmBeforeDelete(
      page,
      page.getByRole("row", { name: new RegExp(jgCode) }),
      "Delete job group",
      jgCode
    );
    await page.getByRole("tab", { name: "Org levels" }).click();
    await assertConfirmBeforeDelete(
      page,
      page.getByRole("row", { name: new RegExp(orgCode) }),
      "Delete org level",
      orgCode
    );
  });
});
