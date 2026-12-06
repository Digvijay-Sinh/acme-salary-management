import { expect, test } from "@playwright/test";

test.describe("Protected Routes Guard", () => {
  for (const route of ["/employees", "/pay-bands", "/audit-trail"]) {
    test(`redirects unauthenticated ${route} visit to /sign-in`, async ({
      page,
    }) => {
      await page.goto(route);

      await page.waitForURL("**/sign-in");
      await expect(
        page.getByRole("heading", { name: "Sign in" })
      ).toBeVisible();
    });
  }
});
