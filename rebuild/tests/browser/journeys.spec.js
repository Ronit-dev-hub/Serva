import { test, expect } from "@playwright/test";
const dialog = (p) => p.getByRole("dialog");
async function addAccount(page, name, balance) {
  await page.getByRole("button", { name: "Add your first account" }).click();
  await dialog(page).getByLabel("Account name").fill(name);
  await dialog(page).getByLabel("Current / starting balance").fill(balance);
  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog(page)).not.toBeVisible();
}
test("accounts → salary → spending → edit → transfer → persistence → undo", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A clearer picture." }),
  ).toBeVisible();
  await addAccount(page, "Test bank", "1000");
  await page.getByRole("button", { name: "Add activity", exact: true }).click();
  await dialog(page)
    .getByRole("button", { name: "Money in", exact: true })
    .click();
  await dialog(page).getByLabel("Amount", { exact: true }).fill("2000");
  await dialog(page)
    .getByLabel("Description", { exact: true })
    .fill("Test salary");
  await dialog(page)
    .getByRole("button", { name: "Add activity", exact: true })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await page.getByRole("button", { name: "Add activity", exact: true }).click();
  await dialog(page).getByLabel("Amount", { exact: true }).fill("125.25");
  await dialog(page).getByLabel("Spending category").fill("Food");
  await dialog(page)
    .getByLabel("Description", { exact: true })
    .fill("Test groceries");
  await dialog(page)
    .getByRole("button", { name: "Add activity", exact: true })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await page.getByRole("link", { name: "Activity", exact: true }).click();
  await expect(
    page.getByRole("row").filter({ hasText: "Test groceries" }),
  ).toContainText("125.25");
  await page
    .getByRole("button", { name: "Edit Test groceries", exact: true })
    .click();
  await dialog(page).getByLabel("Amount", { exact: true }).fill("150");
  await dialog(page).getByRole("button", { name: "Save changes" }).click();
  await expect(dialog(page)).not.toBeVisible();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await page.getByRole("button", { name: "Add account", exact: true }).click();
  await dialog(page).getByLabel("Account name").fill("Test wallet");
  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Add activity", exact: true }).click();
  await dialog(page)
    .getByRole("button", { name: "Transfer", exact: true })
    .click();
  await dialog(page).getByLabel("Amount", { exact: true }).fill("300");
  await dialog(page)
    .getByLabel("From account")
    .selectOption({ label: "Test bank · ₹2,850.00" });
  await dialog(page)
    .getByLabel("To account")
    .selectOption({ label: "Test wallet · ₹0.00" });
  await dialog(page)
    .getByRole("button", { name: "Add activity", exact: true })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await page.reload();
  await expect(
    page.locator(".account-panel").filter({ hasText: "Test bank" }),
  ).toContainText("2,550.00");
  await expect(
    page.locator(".account-panel").filter({ hasText: "Test wallet" }),
  ).toContainText("300.00");
  await page.getByRole("link", { name: "Activity", exact: true }).click();
  await page
    .getByRole("button", { name: "Delete Test groceries", exact: true })
    .click();
  await dialog(page).getByRole("button", { name: "Delete record" }).click();
  await expect(dialog(page)).not.toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Test groceries" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(
    page.getByRole("row").filter({ hasText: "Test groceries" }),
  ).toContainText("150.00");
  expect(errors).toEqual([]);
});
test("opening holdings → partial sale; compound debt → repayment; budget rollover; import preview", async ({
  page,
}) => {
  await page.goto("/");
  await addAccount(page, "Main", "20000");
  await page.getByRole("link", { name: "Investments", exact: true }).click();
  await page.getByRole("button", { name: "Add existing", exact: true }).click();
  await dialog(page).getByLabel("Stock / fund name").fill("Fictional Fund");
  await dialog(page).getByLabel("Quantity held at start").fill("20");
  await dialog(page).getByLabel("Acquisition cost").fill("3000");
  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog(page)).not.toBeVisible();
  await page
    .locator(".holding-row")
    .filter({ hasText: "Fictional Fund" })
    .click();
  await dialog(page).getByRole("button", { name: "Record sale" }).click();
  await dialog(page).getByLabel("Quantity", { exact: true }).fill("5");
  await dialog(page).getByLabel("Amount", { exact: true }).fill("1000");
  await dialog(page)
    .getByRole("button", { name: "Add activity", exact: true })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await expect(page.locator(".holding-row")).toContainText("15 units");
  await expect(page.locator(".holding-row")).toContainText("2,250.00");
  await page.getByRole("link", { name: "Debts", exact: true }).click();
  await page.getByRole("button", { name: "Add existing debt" }).click();
  await dialog(page).getByLabel("Debt name").fill("Test education");
  await dialog(page)
    .getByLabel("Interest arrangement")
    .selectOption("Non-friendly");
  await dialog(page).getByLabel("Annual interest").fill("10");
  await dialog(page).getByLabel("Tenure").fill("2");
  await dialog(page).getByLabel("Regular EMI repayments").check();
  await dialog(page).getByLabel("Monthly EMI").fill("2000");
  await dialog(page).getByLabel("Original principal").fill("10000");
  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog(page)).not.toBeVisible();
  await expect(page.locator(".debt-amount")).toContainText("12,100.00");
  await page.getByRole("button", { name: "Record repayment" }).click();
  await dialog(page)
    .getByRole("button", { name: "Add activity", exact: true })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await expect(page.locator(".debt-amount")).toContainText("10,100.00");
  await page.getByRole("link", { name: "Budgets", exact: true }).click();
  await page.getByRole("button", { name: "Add category budget" }).click();
  await dialog(page).getByLabel("Category name").fill("Food");
  await dialog(page).getByLabel("Monthly limit").fill("1000");
  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Roll over" }).click();
  await dialog(page)
    .getByRole("button", { name: "Roll over", exact: true })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await page.getByRole("button", { name: "Next month", exact: true }).click();
  await expect(page.locator(".budget-row")).toContainText("1,000.00");
  await page.getByRole("link", { name: "Settings & data" }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        accounts: [
          {
            id: "import",
            name: "Imported account",
            type: "Bank account",
            balance: 99,
          },
        ],
        transactions: [],
      }),
    ),
  });
  await expect(
    dialog(page).getByRole("heading", { name: "Preview your import" }),
  ).toBeVisible();
  await dialog(page)
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await expect(page.locator(".account-panel")).toContainText("Main");
});
test("demo isolation, all screens, modal keyboard, responsive overflow and screenshots", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore a demo" }).click();
  await expect(
    page.getByRole("heading", { name: "A clearer picture, Alex." }),
  ).toBeVisible();
  for (const name of [
    "Activity",
    "Budgets",
    "Accounts",
    "Investments",
    "Debts",
    "Overview",
  ]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.locator("main h1")).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
            document.documentElement.clientWidth &&
          window.innerWidth === document.documentElement.clientWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-overview.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Open guide" }).click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Open guide" })).toBeFocused();
  await page.getByRole("button", { name: "Back to my workspace" }).click();
  await expect(
    page.getByRole("button", { name: "Add your first account" }),
  ).toBeVisible();
});

test("business, property and lending round trips; dividends; borrowing; import and recovery", async ({
  page,
}) => {
  await page.goto("/");
  await addAccount(page, "Round trip bank", "50000");
  const d = () => dialog(page);
  async function start(type, purpose) {
    await page
      .getByRole("button", { name: "Add activity", exact: true })
      .click();
    await d().getByRole("button", { name: type, exact: true }).click();
    await d().getByLabel("Purpose", { exact: true }).selectOption(purpose);
  }
  async function save() {
    await d()
      .getByRole("button", { name: "Add activity", exact: true })
      .click();
    await expect(d()).not.toBeVisible();
  }
  await start("Money out", "Investment");
  await d().getByLabel("Investment type").selectOption("Business");
  await d().getByLabel("Business name").fill("Synthetic business");
  await d().getByLabel("Quantity", { exact: true }).fill("10");
  await d().getByLabel("Price per unit").fill("100");
  await save();
  await start("Money in", "Investment Redemption");
  await d().getByLabel("Investment type").selectOption("Business");
  await d()
    .getByLabel("Holding to sell")
    .selectOption({ label: "Synthetic business · 10 units" });
  await d().getByLabel("Quantity", { exact: true }).fill("10");
  await d().getByLabel("Amount", { exact: true }).fill("1500");
  await save();
  await start("Money out", "Investment");
  await d().getByLabel("Investment type").selectOption("Real Estate");
  await d().getByLabel("Property name").fill("Synthetic property");
  await d().getByLabel("Amount", { exact: true }).fill("10000");
  await save();
  await start("Money in", "Investment Redemption");
  await d().getByLabel("Investment type").selectOption("Real Estate");
  await d()
    .getByLabel("Holding to sell")
    .selectOption({ label: "Synthetic property · property" });
  await d().getByLabel("Amount", { exact: true }).fill("12000");
  await save();
  await start("Money out", "Investment");
  await d().getByLabel("Investment type").selectOption("Debt");
  await d().getByLabel("Loan name").fill("Synthetic lending");
  await d().getByLabel("Interest arrangement").selectOption("Non-friendly");
  await d().getByLabel("Annual interest").fill("10");
  await d().getByLabel("Tenure").fill("2");
  await d().getByLabel("Amount", { exact: true }).fill("1000");
  await save();
  await start("Money in", "Investment Redemption");
  await d().getByLabel("Investment type").selectOption("Debt");
  await d()
    .getByLabel("Loan to receive from")
    .selectOption({ label: "Synthetic lending · ₹1,200.00" });
  await d().getByLabel("Amount", { exact: true }).fill("1200");
  await save();
  await start("Money in", "Dividend");
  await d().getByLabel("Asset / property name").fill("Synthetic asset");
  await d().getByLabel("Amount", { exact: true }).fill("100");
  await save();
  await start("Money in", "Debt");
  await d().getByLabel("Debt name").fill("Synthetic borrowing");
  await d().getByLabel("Amount", { exact: true }).fill("500");
  await save();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await expect(page.locator(".account-balance")).toContainText("53,300.00");
  await page.getByRole("link", { name: "Investments", exact: true }).click();
  await page.getByLabel("Include closed holdings").check();
  await expect(page.locator(".holding-row")).toHaveCount(3);
  for (const row of await page.locator(".holding-row").all())
    await expect(row).toContainText("Closed");
  await page.getByRole("link", { name: "Settings & data" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  expect((await download).suggestedFilename()).toMatch(/serva-personal/);
  await page.locator("input[type=file]").setInputFiles({
    name: "replacement.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        accounts: [
          {
            id: "replacement",
            name: "Replacement bank",
            type: "Bank account",
            balance: 99,
          },
        ],
        transactions: [],
      }),
    ),
  });
  await d().getByRole("button", { name: "Import into this workspace" }).click();
  await expect(d()).not.toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Download copy from before import" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await expect(page.locator(".account-panel")).toContainText(
    "Replacement bank",
  );
  await expect(page.locator(".account-balance")).toContainText("99.00");
});

test("corrupt local data is preserved and can be recovered through a reviewed import", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "serva.rebuild.v1.personal",
      "{invalid synthetic json",
    ),
  );
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(
    "stored data has been preserved",
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "repaired.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        accounts: [
          {
            id: "recovered",
            name: "Recovered bank",
            type: "Bank account",
            balance: 88,
          },
        ],
        transactions: [],
      }),
    ),
  });
  await dialog(page)
    .getByRole("button", { name: "Import into this workspace" })
    .click();
  await expect(dialog(page)).not.toBeVisible();
  await page.getByRole("link", { name: "Accounts", exact: true }).click();
  await expect(page.locator(".account-balance")).toContainText("88.00");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("serva.rebuild.v1.personal.before-import"),
    ),
  ).toBe("{invalid synthetic json");
});
