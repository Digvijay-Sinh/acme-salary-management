import { expect, test } from "@playwright/test";

test.describe("Compensation Dashboard", () => {
  test("displays all KPIs, charts, breakdowns, filters data across all dimensions, and supports all drill-down flows", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Work email").fill("hr.manager@acme.com");
    await page.getByLabel("Password", { exact: true }).fill("AcmeHr2026!");
    await page.getByRole("button", { name: "Sign in to workspace" }).click();
    await page.waitForURL("**/dashboard");

    // 1. All dashboard sections, charts, breakdowns, and Latest changes render
    await expect(
      page.getByRole("heading", { name: "How we pay people" })
    ).toBeVisible();
    await expect(page.getByText("Total headcount")).toBeVisible();
    await expect(page.getByText("Total yearly pay cost")).toBeVisible();
    await expect(page.getByText("Average total pay")).toBeVisible();
    await expect(page.getByText("Typical salary")).toBeVisible();
    await expect(page.getByText("Outside band")).toBeVisible();
    await expect(page.getByText("Pay inside band")).toBeVisible();
    await expect(page.getByText("Recent salary changes")).toBeVisible();

    // Pay inside band thirds links
    await expect(
      page.getByRole("link", { name: /Bottom third:/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Middle third:/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Top third:/i })
    ).toBeVisible();

    // Row 2: Pay mix donut + legend & Salary spread histogram bars
    await expect(page.getByRole("heading", { name: "Pay mix" })).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Pay mix donut chart" })
    ).toBeVisible();
    await expect(page.getByText("Base salary", { exact: true })).toBeVisible();
    await expect(page.getByText("Bonus", { exact: true })).toBeVisible();
    await expect(page.getByText("Allowances", { exact: true })).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "Salary spread" })
    ).toBeVisible();
    for (const bucketLabel of [
      "<$40k",
      "$40–65k",
      "$65–90k",
      "$90–120k",
      "$120–160k",
      "$160k+",
    ]) {
      await expect(
        page.getByRole("button", {
          name: new RegExp(bucketLabel.replace(/[+$]/g, "\\$&")),
        })
      ).toBeVisible();
    }

    // Row 3: Pay by country, department, and level breakdowns
    await expect(page.getByText("Pay by country")).toBeVisible();
    await expect(page.getByText("Pay by department")).toBeVisible();
    await expect(page.getByText("Pay by level")).toBeVisible();
    await expect(
      page.locator('a[href^="/employees?country="]').first()
    ).toBeVisible();
    await expect(
      page.locator('a[href^="/employees?department="]').first()
    ).toBeVisible();
    await expect(
      page.locator('a[href^="/employees?level="]').first()
    ).toBeVisible();

    // Latest changes table
    await expect(
      page.getByRole("heading", { name: "Latest changes" })
    ).toBeVisible();
    const latestChangesTable = page.getByRole("table");
    await expect(
      latestChangesTable.getByRole("columnheader", { name: "Who" })
    ).toBeVisible();
    await expect(
      latestChangesTable.getByRole("columnheader", { name: "What changed" })
    ).toBeVisible();
    await expect(
      latestChangesTable.getByRole("columnheader", { name: "When" })
    ).toBeVisible();

    // 2. Multi-filter flow: Country + Department + Level
    const countryFilter = page.getByRole("combobox", {
      name: "Filter by country",
    });
    await countryFilter.click();
    const firstCountryOption = page.getByRole("option").nth(1);
    const selectedCountry = (await firstCountryOption.innerText()).trim();
    const countryRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/dashboard") &&
        res.url().includes("country=") &&
        res.status() === 200
    );
    await firstCountryOption.click();
    await countryRes;

    const deptFilter = page.getByRole("combobox", {
      name: "Filter by department",
    });
    await deptFilter.click();
    const firstDeptOption = page.getByRole("option").nth(1);
    const deptRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/dashboard") &&
        res.url().includes("department=") &&
        res.status() === 200
    );
    await firstDeptOption.click();
    await deptRes;

    const levelFilter = page.getByRole("combobox", {
      name: "Filter by level",
    });
    await levelFilter.click();
    const firstLevelOption = page.getByRole("option").nth(1);
    const levelRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/dashboard") &&
        res.url().includes("orgLevel=") &&
        res.status() === 200
    );
    await firstLevelOption.click();
    await levelRes;

    const expectedCountryParam = encodeURIComponent(selectedCountry).replace(
      /%20/g,
      "\\+"
    );
    await expect(
      page.getByRole("link", { name: /Below band/i })
    ).toHaveAttribute(
      "href",
      new RegExp(
        `/employees\\?band=below&country=${expectedCountryParam}&department=.*&level=.*`
      )
    );
    await expect(
      page.getByRole("link", { name: /Above band/i })
    ).toHaveAttribute(
      "href",
      new RegExp(
        `/employees\\?band=above&country=${expectedCountryParam}&department=.*&level=.*`
      )
    );
    await expect(
      page.getByRole("link", { name: /Bottom third:/i })
    ).toHaveAttribute(
      "href",
      new RegExp(
        `/employees\\?band=within&country=${expectedCountryParam}&department=.*&level=.*`
      )
    );

    // 3. Reset restores unfiltered state
    const resetResponsePromise = page.waitForResponse(
      (res) =>
        res.url().endsWith("/api/v1/dashboard") && res.status() === 200
    );
    await page.getByRole("button", { name: "Reset" }).click();
    await resetResponsePromise;

    await expect(
      page.getByRole("link", { name: /Below band/i })
    ).toHaveAttribute("href", "/employees?band=below");
    await expect(
      page.getByRole("link", { name: /Above band/i })
    ).toHaveAttribute("href", "/employees?band=above");
    await expect(
      page.getByRole("link", { name: /Bottom third:/i })
    ).toHaveAttribute("href", "/employees?band=within");

    // 4. Drill-down flows from KPIs & Band Thirds
    await page.getByRole("link", { name: /Below band/i }).click();
    await page.waitForURL("**/employees?band=below");
    await expect(
      page.getByRole("button", { name: /Below band/i })
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/dashboard");
    await page.getByRole("link", { name: /Above band/i }).click();
    await page.waitForURL("**/employees?band=above");
    await expect(
      page.getByRole("button", { name: /Above band/i })
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/dashboard");
    await page.getByRole("link", { name: /Bottom third:/i }).click();
    await page.waitForURL("**/employees?band=within");
    await expect(
      page.getByRole("button", { name: /Within band/i })
    ).toHaveAttribute("aria-pressed", "true");

    // 5. Drill-down flows from Row 3 Breakdowns (Country, Department, Level)
    await page.goto("/dashboard");
    await page.locator('a[href^="/employees?country="]').first().click();
    await page.waitForURL(/\/employees\?country=/);
    await expect(page.getByRole("heading", { name: "Employees" })).toBeVisible();

    await page.goto("/dashboard");
    await page.locator('a[href^="/employees?department="]').first().click();
    await page.waitForURL(/\/employees\?department=/);
    await expect(page.getByRole("heading", { name: "Employees" })).toBeVisible();

    await page.goto("/dashboard");
    await page.locator('a[href^="/employees?level="]').first().click();
    await page.waitForURL(/\/employees\?level=/);
    await expect(page.getByRole("heading", { name: "Employees" })).toBeVisible();

    // 6. Latest changes "View all" navigates to Audit trail
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "View all" }).click();
    await page.waitForURL("**/audit-trail");
    await expect(
      page.getByRole("heading", { name: "Audit trail" })
    ).toBeVisible();
  });
});
