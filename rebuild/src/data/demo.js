import { emptyState, today, nextMonth } from "../domain/finance.js";
export function demoState() {
  const month = today().slice(0, 7),
    date = (day) => `${month}-${String(day).padStart(2, "0")}`;
  const s = emptyState();
  s.profile = { name: "Alex", currency: "INR" };
  s.accounts = [
    {
      id: "bank",
      name: "Everyday account",
      type: "Bank account",
      balance: 82450,
    },
    {
      id: "savings",
      name: "Rainy day fund",
      type: "Bank account",
      balance: 150000,
    },
    {
      id: "trading",
      name: "Investing account",
      type: "Trading account",
      balance: 12500,
    },
    { id: "wallet", name: "Pocket money", type: "E-Wallet", balance: 3200 },
  ];
  let i = 0;
  const t = (type, causeClass, amount, day, description, extra = {}) => ({
    id: `demo-${++i}`,
    type,
    causeClass,
    amount,
    date: date(day),
    description,
    sourceAccount: "bank",
    ...extra,
  });
  s.transactions = [
    t("Income", "Physical Compensation", 95000, 1, "Monthly salary", {
      payer: "Example Studio",
    }),
    t("Expense", "Goods & Services", 22000, 2, "A place to call home", {
      category: "Home & bills",
      payee: "Monthly rent",
    }),
    t("Expense", "Investment", 15000, 3, "Building for the future", {
      investmentCategory: "Stocks",
      stockName: "Example Index ETF",
      quantity: 100,
      sourceAccount: "trading",
    }),
    t("Expense", "Goods & Services", 2400, 5, "The weekly grocery run", {
      category: "Food & groceries",
    }),
    t("Expense", "Goods & Services", 1800, 8, "Coffee, catch-ups & dinner", {
      category: "Going out",
    }),
    t("Expense", "Debt Repayment", 5500, 10, "Education loan payment", {
      debtName: "Education loan",
    }),
    t("Income", "Dividend", 1250, 12, "A little from your investments", {
      asset: "Example Index ETF",
      dividendCategory: "Stock",
    }),
    t("Expense", "Goods & Services", 2100, 14, "Internet & electricity", {
      category: "Home & bills",
    }),
    t("Expense", "Goods & Services", 1250, 16, "Getting around town", {
      category: "Getting around",
    }),
    t("Expense", "Goods & Services", 3200, 18, "Weekend with friends", {
      category: "Going out",
    }),
    t("Expense", "Goods & Services", 1850, 19, "Fresh pantry, fresh week", {
      category: "Food & groceries",
    }),
  ];
  s.historicalAssets = [
    {
      id: "h-stock",
      category: "Stocks",
      stockName: "Example Index ETF",
      amount: 105000,
      quantity: 700,
      originalDate: "2025-01-10",
    },
    {
      id: "h-debt",
      type: "debt",
      status: "active",
      debtName: "Education loan",
      debtCategory: "Non-friendly",
      amount: 150000,
      interest: 8,
      tenure: 3,
      emiType: true,
      emi: 5500,
      paidTillNow: 66000,
      originalDate: "2025-02-01",
    },
    {
      id: "h-lend",
      category: "Debt",
      debtName: "A hand to a friend",
      borrowerName: "Demo friend",
      debtCategory: "Friendly",
      amount: 10000,
      receivedTillNow: 2000,
      originalDate: "2026-02-01",
    },
  ];
  s.budgetCategories = [
    ["Home & bills", 26000],
    ["Food & groceries", 8000],
    ["Going out", 4500],
    ["Getting around", 3000],
  ].map(([name, limit], j) => ({
    id: `b-${j}`,
    name,
    monthlyBudgets: { [month]: limit, [nextMonth(month)]: limit },
  }));
  s.categories = s.budgetCategories.map((b) => ({
    id: `cat-${b.id}`,
    name: b.name,
  }));
  return s;
}
