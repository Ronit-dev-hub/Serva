import { test, expect } from "@playwright/test";
test("emulator signup, atomic account/activity save, sign-out, sign-in and persistence", async ({
  page,
}) => {
  const email = `synthetic-ui-${Date.now()}@example.test`,
    password = "Synthetic-ui-only-6721";
  await page.goto("/#settings");
  await page.getByRole("button", { name: "Connect emulator" }).click();
  const d = () => page.getByRole("dialog");
  await d().getByLabel("Email", { exact: true }).fill(email);
  await d().getByLabel("Password", { exact: true }).fill(password);
  await d().getByLabel("Create a new emulator account").check();
  await d().getByRole("button", { name: "Open workspace" }).click();
  await expect(d()).not.toBeVisible();
  await expect(
    page.getByText("Emulator connected", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await page
    .getByRole("button", { name: "Add account", exact: true })
    .first()
    .click();
  await d().getByLabel("Account name").fill("Synthetic emulator bank");
  await d().getByLabel("Current / starting balance").fill("1000");
  await d().getByRole("button", { name: "Save", exact: true }).click();
  await expect(d()).not.toBeVisible();
  await page.getByRole("button", { name: "Add activity", exact: true }).click();
  await d().getByRole("button", { name: "Money in", exact: true }).click();
  await d().getByLabel("Amount", { exact: true }).fill("2000");
  await d().getByRole("button", { name: "Add activity", exact: true }).click();
  await expect(d()).not.toBeVisible();
  await expect(page.locator(".account-balance")).toContainText("3,000.00");
  await page.getByRole("link", { name: "Settings & data" }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Connect emulator" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Connect emulator" }).click();
  await d().getByLabel("Email", { exact: true }).fill(email);
  await d().getByLabel("Password", { exact: true }).fill(password);
  await d().getByRole("button", { name: "Open workspace" }).click();
  await expect(d()).not.toBeVisible();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await expect(page.locator(".account-balance")).toContainText("3,000.00");
});
