import { expect, test } from "@playwright/test";

test.describe("HR Authentication", () => {
  test("renders /sign-in UI, toggles password visibility, and validates empty submit", async ({
    page,
  }) => {
    await page.goto("/sign-in");

    await expect(
      page.getByRole("heading", {
        name: "Stop losing hours to broken salary spreadsheets.",
      })
    ).toBeVisible();

    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByText("HR Manager", { exact: true })).toBeVisible();

    const emailInput = page.getByLabel("Work email");
    const passwordInput = page.getByLabel("Password", { exact: true });

    await expect(emailInput).toHaveValue("");
    await expect(passwordInput).toHaveValue("");
    await expect(passwordInput).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Show password" }).click();
    await expect(passwordInput).toHaveAttribute("type", "text");

    await page.getByRole("button", { name: "Sign in to workspace" }).click();
    await expect(
      page.getByLabel("HR Manager sign in").getByRole("alert")
    ).toContainText(/enter your acme work email and password/i);
  });

  test("redirects unauthenticated /dashboard visit to /sign-in", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    await page.waitForURL("**/sign-in");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});
