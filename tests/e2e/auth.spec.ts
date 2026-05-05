import { test, expect } from "@playwright/test";

test("alice can log in via the form and lands on her own orders", async ({
  page,
}) => {
  await page.goto("/login");
  await page.fill("#email", "alice@demo.test");
  await page.fill("#password", "demo1234");
  await page.click('button[type="submit"]');

  await page.waitForURL(/\/orders\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { name: /^Your orders$/ }),
  ).toBeVisible();
});
