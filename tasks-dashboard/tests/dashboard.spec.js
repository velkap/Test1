const { test, expect } = require("@playwright/test");

test("loads with an empty state", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#statTotal")).toHaveText("0");
  await expect(page.locator("#emptyState")).toBeVisible();
});

test("adding items updates summary counts and list", async ({ page }) => {
  await page.goto("/");

  await page.fill("#titleInput", "No date task");
  await page.click('#addForm button[type="submit"]');

  await page.fill("#titleInput", "Upcoming task");
  await page.fill("#dateInput", "2999-01-01");
  await page.click('#addForm button[type="submit"]');

  await expect(page.locator("#statTotal")).toHaveText("2");
  await expect(page.locator(".item")).toHaveCount(2);
  await expect(page.locator("#emptyState")).toBeHidden();
});

test("marking an item done updates the completed count", async ({ page }) => {
  await page.goto("/");

  await page.fill("#titleInput", "Task to complete");
  await page.click('#addForm button[type="submit"]');

  await expect(page.locator("#statDone")).toHaveText("0");
  await page.click(".item .item-checkbox");
  await expect(page.locator("#statDone")).toHaveText("1");
});

test("filter tabs narrow the visible list", async ({ page }) => {
  await page.goto("/");

  await page.fill("#titleInput", "Overdue item");
  await page.fill("#dateInput", "2000-01-01");
  await page.click('#addForm button[type="submit"]');

  await page.fill("#titleInput", "Upcoming item");
  await page.fill("#dateInput", "2999-01-01");
  await page.click('#addForm button[type="submit"]');

  await page.click('.filter-btn[data-filter="overdue"]');
  await expect(page.locator(".item")).toHaveCount(1);
  await expect(page.locator(".item-title")).toHaveText("Overdue item");
});

test("delete removes an item", async ({ page }) => {
  await page.goto("/");

  await page.fill("#titleInput", "Temporary task");
  await page.click('#addForm button[type="submit"]');
  await expect(page.locator(".item")).toHaveCount(1);

  await page.click(".delete-btn");
  await expect(page.locator(".item")).toHaveCount(0);
  await expect(page.locator("#emptyState")).toBeVisible();
});
