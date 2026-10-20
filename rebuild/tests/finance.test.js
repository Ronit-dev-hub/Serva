import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyState,
  saveAccount,
  saveTransaction,
  saveHistorical,
  holdings,
  debts,
  periodSummary,
  removeRecord,
  budgets,
  saveBudget,
  rollover,
  copyBudgets,
  dateKey,
  validDate,
  nextMonth,
} from "../src/domain/finance.js";
import { importSnapshot, exportText } from "../src/domain/import.js";
import { persistWorkspace, loadWorkspace } from "../src/data/storage.js";
const base = () => ({
  ...emptyState(),
  accounts: [
    { id: "a", name: "Bank", type: "Bank account", balance: 1000 },
    { id: "b", name: "Wallet", type: "E-Wallet", balance: 0 },
  ],
});
const tx = (fields) => ({
  type: "Expense",
  causeClass: "Goods & Services",
  amount: 10,
  date: "2026-10-20",
  sourceAccount: "a",
  category: "Food",
  ...fields,
});
test("cash flow, transfer conservation and month boundaries", () => {
  let s = saveTransaction(
    base(),
    tx({ type: "Income", causeClass: "Physical Compensation", amount: 2000 }),
  );
  s = saveTransaction(s, tx({ amount: 125.25 }));
  s = saveTransaction(
    s,
    tx({ type: "Transfer", source: "a", destination: "b", amount: 300 }),
  );
  assert.equal(s.accounts[0].balance, 2574.75);
  assert.equal(s.accounts[1].balance, 300);
  assert.equal(periodSummary(s, "2026-10").net, 1874.75);
  assert.equal(periodSummary(s, "2026-09").income, 0);
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Debt",
      debtName: "Friend",
      debtCategory: "Friendly",
      amount: 200,
    }),
  );
  assert.equal(periodSummary(s, "2026-10").income, 2000);
  assert.equal(periodSummary(s, "2026-10").borrowed, 200);
});
test("edit and delete reverse cash once; input state is immutable", () => {
  const original = base();
  let s = saveTransaction(original, tx({ id: "expense", amount: 100 }));
  s = saveTransaction(s, tx({ id: "expense", amount: 150 }));
  assert.equal(s.accounts[0].balance, 850);
  assert.equal(s.transactions.length, 1);
  s = removeRecord(s, "transactions", "expense");
  assert.equal(s.accounts[0].balance, 1000);
  assert.equal(original.accounts[0].balance, 1000);
});
test("pooled average cost, historical holding, partial sale, dividend, closed history", () => {
  let s = saveHistorical(base(), {
    category: "Stocks",
    stockName: "Fund",
    quantity: 10,
    amount: 1000,
    originalDate: "2020-01-01",
  });
  assert.equal(s.accounts[0].balance, 1000);
  s = saveTransaction(
    s,
    tx({
      causeClass: "Investment",
      investmentCategory: "Stocks",
      stockName: "Fund",
      quantity: 10,
      amount: 2000,
    }),
  );
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Stocks",
      stockName: "Fund",
      quantity: 5,
      amount: 1000,
    }),
  );
  const h = holdings(s)[0];
  assert.equal(h.cost, 2250);
  assert.equal(h.quantity, 15);
  assert.equal(h.average, 150);
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Dividend",
      asset: "Fund",
      dividendCategory: "Stock",
      amount: 50,
    }),
  );
  assert.equal(holdings(s)[0].cost, 2250);
  assert.throws(
    () =>
      saveTransaction(
        s,
        tx({
          type: "Income",
          causeClass: "Investment Redemption",
          investmentCategory: "Stocks",
          stockName: "Fund",
          quantity: 16,
          amount: 1000,
        }),
      ),
    /cannot exceed/,
  );
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Stocks",
      stockName: "Fund",
      quantity: 15,
      amount: 3000,
    }),
  );
  assert.equal(holdings(s)[0].closed, true);
});
test("original two-pass pooled basis preserved for purchase after sale", () => {
  const s = base();
  s.transactions = [
    tx({
      id: "buy1",
      causeClass: "Investment",
      investmentCategory: "Stocks",
      stockName: "X",
      quantity: 10,
      amount: 1000,
      date: "2026-01-01",
    }),
    tx({
      id: "sell",
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Stocks",
      stockName: "X",
      quantity: 5,
      amount: 1000,
      date: "2026-02-01",
    }),
    tx({
      id: "buy2",
      causeClass: "Investment",
      investmentCategory: "Stocks",
      stockName: "X",
      quantity: 10,
      amount: 2000,
      date: "2026-03-01",
    }),
  ];
  assert.equal(holdings(s)[0].cost, 2250);
});
test("property purchase and full sale; duplicate lots blocked", () => {
  let s = saveTransaction(
    base(),
    tx({
      id: "property",
      causeClass: "Investment",
      investmentCategory: "Real Estate",
      propertyName: "Home",
      amount: 50000,
    }),
  );
  assert.equal(holdings(s)[0].value, 50000);
  assert.throws(
    () =>
      saveHistorical(s, {
        category: "Real Estate",
        propertyName: "Home",
        amount: 100,
        originalDate: "2020-01-01",
      }),
    /unique property/,
  );
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Real Estate",
      property: "Home",
      amount: 60000,
    }),
  );
  assert.equal(holdings(s)[0].closed, true);
  assert.throws(() => removeRecord(s, "transactions", "property"), /orphan/);
});
test("lending simple interest and opening receipts included once", () => {
  let s = saveHistorical(base(), {
    id: "loan",
    category: "Debt",
    debtName: "Lending",
    debtCategory: "Non-friendly",
    amount: 10000,
    interestRate: 10,
    tenure: 2,
    receivedTillNow: 1000,
    originalDate: "2020-01-01",
  });
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Debt",
      debtIdentifier: "loan",
      amount: 1000,
    }),
  );
  assert.equal(holdings(s)[0].value, 10000);
  assert.equal(holdings(s)[0].received, 2000);
  assert.throws(
    () =>
      saveTransaction(
        s,
        tx({
          type: "Income",
          causeClass: "Investment Redemption",
          investmentCategory: "Debt",
          debtIdentifier: "loan",
          amount: 11000,
        }),
      ),
    /cannot exceed/,
  );
});
test("friendly, simple and user-chosen annual compound liabilities", () => {
  for (const [arrangement, expected] of [
    [{ debtCategory: "Friendly" }, 8000],
    [{ debtCategory: "Non-friendly", interest: 10, tenure: 2 }, 10000],
    [
      {
        debtCategory: "Non-friendly",
        interest: 10,
        tenure: 2,
        emiType: true,
        emi: 2000,
      },
      10100,
    ],
  ]) {
    let s = base();
    s.accounts[0].balance = 5000;
    s = saveHistorical(s, {
      id: "d",
      type: "debt",
      status: "active",
      debtName: "Loan",
      amount: 10000,
      paidTillNow: 0,
      originalDate: "2020-01-01",
      ...arrangement,
    });
    s = saveTransaction(
      s,
      tx({ causeClass: "Debt Repayment", debtName: "Loan", amount: 2000 }),
    );
    assert.ok(Math.abs(debts(s)[0].remaining - expected) < 1e-8);
    assert.throws(
      () => removeRecord(s, "historicalAssets", "d"),
      /orphan|overpay/,
    );
  }
});
test("repayment insufficient funds, EMI amount and overpayment validation", () => {
  let s = saveHistorical(base(), {
    type: "debt",
    debtName: "Loan",
    debtCategory: "Non-friendly",
    emiType: true,
    emi: 500,
    interest: 10,
    tenure: 1,
    amount: 1000,
    originalDate: "2020-01-01",
  });
  assert.throws(
    () =>
      saveTransaction(
        s,
        tx({ causeClass: "Debt Repayment", debtName: "Loan", amount: 400 }),
      ),
    /must equal/,
  );
  s.accounts[0].balance = 400;
  assert.throws(
    () =>
      saveTransaction(
        s,
        tx({ causeClass: "Debt Repayment", debtName: "Loan", amount: 500 }),
      ),
    /insufficient/,
  );
});
test("signed rollover, duplicate protection, copy overwrites and December boundary", () => {
  let s = saveBudget(
    base(),
    { id: "food", name: "Food", limit: 1000 },
    "2026-12",
  );
  s = saveTransaction(s, tx({ amount: 1200, date: "2026-12-10" }));
  s = rollover(s, "food", "2026-12");
  assert.equal(budgets(s, "2027-01")[0].budget, -200);
  assert.throws(() => rollover(s, "food", "2026-12"), /already/);
  s = copyBudgets(s, "2026-12");
  assert.equal(budgets(s, "2027-01")[0].budget, 1000);
  assert.equal(nextMonth("2026-12"), "2027-01");
});
test("strict money, quantities, calendar dates and transfer validation", () => {
  for (const amount of [-1, 0, NaN, Infinity, 1.001, 1e14])
    assert.throws(() => saveTransaction(base(), tx({ amount })), /amount/);
  assert.equal(validDate("2026-02-29"), false);
  assert.equal(validDate("2024-02-29"), true);
  assert.throws(
    () => saveTransaction(base(), tx({ date: "2026-02-30" })),
    /date/,
  );
  assert.throws(
    () =>
      saveTransaction(
        base(),
        tx({ type: "Transfer", source: "a", destination: "a" }),
      ),
    /different/,
  );
  const s = base();
  s.accounts[0].type = "Credit card";
  assert.throws(
    () =>
      saveTransaction(
        s,
        tx({ type: "Transfer", source: "a", destination: "b" }),
      ),
    /Credit/,
  );
});
test("linked account deletion blocked; rename/reconcile preserves records", () => {
  let s = saveTransaction(base(), tx({}));
  assert.throws(() => removeRecord(s, "accounts", "a"), /activity/);
  s = saveAccount(s, { ...s.accounts[0], name: "Renamed", balance: 900 });
  assert.equal(s.transactions.length, 1);
  assert.equal(s.accounts[0].balance, 900);
});
test("JSON migration preserves unknown fields, balance snapshots, timestamp and type normalization", () => {
  const s = base();
  s.accounts[0].custom = "keep";
  s.transactions = [
    tx({
      id: "t",
      type: "expense",
      date: { seconds: new Date("2026-10-01T12:00:00Z").getTime() / 1000 },
      amount: 100,
    }),
  ];
  const result = importSnapshot(s);
  assert.equal(result.accounts[0].balance, 1000);
  assert.equal(result.accounts[0].custom, "keep");
  assert.equal(result.transactions[0].type, "Expense");
  assert.equal(result.transactions[0].date, "2026-10-01");
  assert.deepEqual(
    importSnapshot(JSON.parse(exportText(result))).accounts,
    result.accounts,
  );
  assert.equal(dateKey("2026-01-01"), "2026-01-01");
  assert.throws(
    () => importSnapshot({ ...s, accounts: [] }),
    /missing account/,
  );
  assert.throws(
    () =>
      importSnapshot({
        ...s,
        transactions: [tx({ id: "x", amount: "broken" })],
      }),
    /Invalid amount/,
  );
});
test("persistence failures are visible, revisions prevent stale writes and demo is isolated", () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => map.get(k) || null,
    setItem: (k, v) => map.set(k, v),
  };
  const s = persistWorkspace("personal", base(), 0);
  assert.equal(s.revision, 1);
  assert.equal(loadWorkspace("personal").accounts.length, 2);
  assert.equal(loadWorkspace("demo").accounts.length, 0);
  assert.throws(() => persistWorkspace("personal", base(), 0), /another tab/);
  globalThis.localStorage.setItem = () => {
    throw Error("Quota exceeded");
  };
  assert.throws(() => persistWorkspace("personal", s, 1), /Quota/);
});

// Execute the original pure aggregation body with synthetic data; never initialize Firebase.
import { readFileSync } from "node:fs";
const referenceSource = readFileSync(
  new URL("../../src/api/transactions.js", import.meta.url),
  "utf8",
);
const originalAggregation = new Function(
  "getTransactions",
  "getHistoricalAssets",
  "getDebtInvestments",
  `${referenceSource.slice(referenceSource.indexOf("export const getProcessedInvestmentData")).replace("export const getProcessedInvestmentData =", "const getProcessedInvestmentData =")}; return getProcessedInvestmentData();`,
);
test("verified source parity: pooled stocks/business, property disposal and transactional lending", async () => {
  const s = base();
  s.historicalAssets = [
    {
      id: "hs",
      category: "Stocks",
      stockName: "Index",
      quantity: 10,
      amount: 1000,
    },
    {
      id: "hb",
      category: "Business",
      businessName: "Venture",
      quantity: 5,
      amount: 500,
    },
    { id: "hp", category: "Real Estate", propertyName: "Plot", amount: 10000 },
  ];
  s.transactions = [
    tx({
      id: "buy",
      causeClass: "Investment",
      investmentCategory: "Stocks",
      stockName: "Index",
      quantity: 10,
      amount: 2000,
    }),
    tx({
      id: "sell",
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Stocks",
      stockName: "Index",
      quantity: 5,
      amount: 1000,
    }),
    tx({
      id: "sellp",
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Real Estate",
      property: "Plot",
      amount: 12000,
    }),
    tx({
      id: "lend",
      causeClass: "Investment",
      investmentCategory: "Debt",
      debtName: "Loan",
      debtCategory: "Non-friendly",
      amount: 10000,
      interest: 10,
      tenure: 2,
    }),
    tx({
      id: "receive",
      type: "Income",
      causeClass: "Investment Redemption",
      investmentCategory: "Debt",
      debtIdentifier: "lend",
      amount: 2000,
    }),
  ];
  const old = await originalAggregation(
    async () => s.transactions,
    async () => s.historicalAssets,
    async () => [
      { ...s.transactions.find((t) => t.id === "lend"), paidTillNow: 2000 },
    ],
  );
  const current = holdings(s).filter((h) => !h.closed);
  assert.equal(
    current.find((h) => h.category === "Stocks").cost,
    old.stocksInvestments[0].totalAmount,
  );
  assert.equal(
    current.find((h) => h.category === "Business").cost,
    old.businessInvestments[0].totalAmount,
  );
  assert.equal(
    current.filter((h) => h.category === "Real Estate").length,
    old.realEstateInvestments.length,
  );
  assert.equal(
    current.find((h) => h.category === "Debt").value,
    old.debtInvestments[0].toReceive,
  );
  assert.equal(
    current.reduce((total, h) => total + h.value, 0),
    old.totalInvested,
  );
});

test("final EMI can settle the smaller remaining amount without overpayment", () => {
  let s = saveHistorical(base(), {
    id: "final",
    type: "debt",
    debtName: "Final loan",
    debtCategory: "Non-friendly",
    emiType: true,
    emi: 500,
    interest: 10,
    tenure: 1,
    amount: 1000,
    paidTillNow: 1000,
    originalDate: "2020-01-01",
  });
  s = saveTransaction(
    s,
    tx({ causeClass: "Debt Repayment", debtName: "Final loan", amount: 100 }),
  );
  assert.equal(debts(s)[0].remaining, 0);
});

test("repeated borrowing with matching terms aggregates; divergent terms cannot silently merge", () => {
  let s = saveTransaction(
    base(),
    tx({
      type: "Income",
      causeClass: "Debt",
      debtName: "Friend",
      debtCategory: "Friendly",
      amount: 100,
    }),
  );
  s = saveTransaction(
    s,
    tx({
      type: "Income",
      causeClass: "Debt",
      debtName: "Friend",
      debtCategory: "Friendly",
      amount: 200,
    }),
  );
  assert.equal(debts(s)[0].remaining, 300);
  assert.throws(
    () =>
      saveTransaction(
        s,
        tx({
          type: "Income",
          causeClass: "Debt",
          debtName: "Friend",
          debtCategory: "Non-friendly",
          interest: 10,
          tenure: 1,
          amount: 100,
        }),
      ),
    /different/,
  );
});
test("credential-like profile fields are omitted without mutating the source snapshot", () => {
  const original = {
    ...base(),
    profile: {
      name: "Synthetic",
      currency: "INR",
      password: "synthetic-value",
      accessToken: "synthetic-token",
    },
  };
  const result = importSnapshot(original);
  assert.equal(result.profile.password, undefined);
  assert.equal(result.profile.accessToken, undefined);
  assert.equal(original.profile.password, "synthetic-value");
});
