import { test, expect } from "../fixtures/auth";

// 1 Espresso ($3.50) + 2 Cappuccino (2 * $4.50) = $12.50 subtotal
// tax 8% = round(100) = $1.00
// total = $13.50
test("created order shows the correct total in the orders table", async ({
  alicePage,
}) => {
  const customerName = `QA Customer ${Date.now()}`;

  await alicePage.goto("/orders/new");

  const espresso = alicePage
    .locator("button", { hasText: "Espresso" })
    .first();
  await expect(espresso).toBeVisible();
  await espresso.click();

  const cappuccino = alicePage
    .locator("button", { hasText: "Cappuccino" })
    .first();
  await cappuccino.click();
  await cappuccino.click();

  await alicePage.fill("#customer", customerName);

  const placeOrder = alicePage.getByRole("button", {
    name: /Place order · \$13\.50/,
  });
  await expect(placeOrder).toBeVisible();
  await placeOrder.click();

  await alicePage.waitForURL(/\/orders\/[0-9a-f-]{36}$/);

  const row = alicePage.locator("tr", { hasText: customerName }).first();
  await expect(row).toBeVisible();
  await expect(row).toContainText("$13.50");
});
