export const CAUSES = {
  Income: [
    "Physical Compensation",
    "Dividend",
    "Investment Redemption",
    "Debt",
  ],
  Expense: ["Goods & Services", "Investment", "Debt Repayment"],
  Transfer: [],
};
export const ASSET_TYPES = ["Stocks", "Business", "Real Estate", "Debt"];
export const ACCOUNT_TYPES = [
  "Bank account",
  "Cash in hand",
  "Trading account",
  "E-Wallet",
];
export const CURRENCIES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "CNY",
  "KRW",
  "SGD",
  "HKD",
  "NOK",
  "SEK",
  "DKK",
  "PLN",
  "CZK",
  "HUF",
  "RUB",
  "BRL",
  "MXN",
  "ZAR",
  "TRY",
  "AED",
  "SAR",
];
export const uid = () => crypto.randomUUID();
export const num = (v) => Number(v) || 0;
export const cents = (v) =>
  Math.round((Number(v) + Number.EPSILON) * 100) / 100;
export const sum = (rows, field = "amount") =>
  rows.reduce((s, r) => s + num(r[field]), 0);
export const today = () => dateKey(new Date());
export function dateKey(v) {
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d =
    v && typeof v === "object" && ("seconds" in v || "_seconds" in v)
      ? new Date((v.seconds ?? v._seconds) * 1000)
      : new Date(v);
  if (Number.isNaN(d.getTime()))
    throw Error(
      "A record has an invalid date. Fix it in a copy before importing.",
    );
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
export function nextMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}`;
}
export function emptyState() {
  return {
    version: 1,
    revision: 0,
    profile: { name: "", currency: "INR" },
    accounts: [],
    transactions: [],
    historicalAssets: [],
    categories: [],
    budgetCategories: [],
  };
}
export const money = (v, currency = "INR") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num(v));
export const label = (t) =>
  t.description ||
  t.payer ||
  t.payee ||
  t.debtName ||
  t.stockName ||
  t.businessName ||
  t.propertyName ||
  t.property ||
  (t.type === "Transfer" ? "Between your accounts" : t.causeClass);
export const assetName = (t) =>
  t.stockName ||
  t.businessName ||
  t.propertyName ||
  t.property ||
  t.debtName ||
  "Unnamed asset";
export function periodSummary(s, month) {
  const rows = s.transactions.filter((t) => t.date.startsWith(month));
  const by = (c) =>
    sum(rows.filter((t) => t.type !== "Transfer" && t.causeClass === c));
  const earned = by("Physical Compensation"),
    dividends = by("Dividend"),
    redeemed = by("Investment Redemption");
  const spent = by("Goods & Services"),
    invested = by("Investment"),
    repaid = by("Debt Repayment"),
    borrowed = by("Debt");
  return {
    earned,
    dividends,
    redeemed,
    spent,
    invested,
    repaid,
    borrowed,
    income: earned + dividends + redeemed,
    outflow: spent + invested + repaid,
    net: earned + dividends + redeemed - spent - invested - repaid,
    rows,
  };
}
export function budgets(s, month) {
  return s.budgetCategories.map((b) => {
    const budget = num(b.monthlyBudgets?.[month]);
    const spent = sum(
      s.transactions.filter(
        (t) =>
          t.date.startsWith(month) &&
          t.type === "Expense" &&
          t.causeClass === "Goods & Services" &&
          t.category === b.name,
      ),
    );
    return { ...b, budget, spent, left: budget - spent };
  });
}
export function liabilityTotal(d) {
  const p = num(d.amount),
    r = num(d.interest) / 100,
    y = num(d.tenure);
  if (d.debtCategory === "Friendly" || !r || !y) return p;
  return d.emiType ? p * Math.pow(1 + r, y) : p * (1 + r * y);
}
export function debts(s) {
  const map = new Map();
  s.transactions
    .filter((t) => t.causeClass === "Debt")
    .forEach((t) => {
      const name = t.debtName || `${t.payer || t.payee}_${t.debtCategory}`;
      if (!map.has(name))
        map.set(name, {
          ...t,
          debtName: name,
          amount: 0,
          paidTillNow: 0,
          history: false,
        });
      const d = map.get(name);
      if (t.type === "Income") d.amount += num(t.amount);
      else d.paidTillNow += num(t.amount);
    });
  s.historicalAssets
    .filter((t) => t.type === "debt" && t.status !== "deleted")
    .forEach((t) => map.set(t.debtName, { ...t, history: true }));
  return [...map.values()].map((d) => {
    const repaid =
      num(d.paidTillNow) +
      sum(
        s.transactions.filter(
          (t) => t.causeClass === "Debt Repayment" && t.debtName === d.debtName,
        ),
      );
    const total = liabilityTotal(d);
    return { ...d, total, repaid, remaining: Math.max(0, total - repaid) };
  });
}
export function holdings(s) {
  const map = new Map();
  const acquisitions = [
    ...s.historicalAssets
      .filter((a) => a.type !== "debt")
      .map((a) => ({ ...a, investmentCategory: a.category, history: true })),
    ...s.transactions.filter((t) => t.causeClass === "Investment"),
  ];
  for (const a of acquisitions) {
    const category = a.investmentCategory,
      name = assetName(a),
      key = `${category}:${category === "Debt" ? a.id : name}`;
    if (!ASSET_TYPES.includes(category)) continue;
    const amount = num(a.amount ?? a.value);
    if (category === "Debt") {
      const received =
        num(a.receivedTillNow) +
        sum(
          s.transactions.filter(
            (t) =>
              t.causeClass === "Investment Redemption" &&
              t.investmentCategory === "Debt" &&
              t.debtIdentifier === a.id,
          ),
        );
      const total =
        a.debtCategory === "Friendly"
          ? amount
          : amount *
            (1 + (num(a.interest ?? a.interestRate) * num(a.tenure)) / 100);
      map.set(key, {
        ...a,
        key,
        name,
        category,
        cost: amount,
        quantity: 0,
        total,
        received,
        value: Math.max(0, total - received),
      });
    } else if (!map.has(key))
      map.set(key, {
        ...a,
        key,
        name,
        category,
        cost: amount,
        quantity: num(a.quantity),
        value: amount,
        closed: false,
      });
    else if (category !== "Real Estate") {
      const h = map.get(key);
      h.cost += amount;
      h.quantity += num(a.quantity);
    }
  }
  for (const t of s.transactions.filter(
    (t) =>
      t.causeClass === "Investment Redemption" &&
      t.investmentCategory !== "Debt",
  )) {
    const h = map.get(`${t.investmentCategory}:${assetName(t)}`);
    if (!h) continue;
    if (h.category === "Real Estate") {
      h.closed = true;
      h.value = 0;
    } else {
      const avg = h.quantity > 0 ? h.cost / h.quantity : 0;
      h.cost -= avg * num(t.quantity);
      h.quantity -= num(t.quantity);
      h.value = h.cost;
    }
  }
  return [...map.values()].map((h) => ({
    ...h,
    value:
      h.category === "Debt" || h.category === "Real Estate" ? h.value : h.cost,
    closed:
      h.category === "Debt"
        ? h.value <= 0
        : h.category === "Real Estate"
          ? h.closed
          : h.quantity <= 0,
    average: h.quantity > 0 ? h.cost / h.quantity : 0,
  }));
}
function requireValue(ok, msg) {
  if (!ok) throw Error(msg);
}
function cash(v, positive = true) {
  const n = Number(v);
  requireValue(
    v !== "" &&
      Number.isFinite(n) &&
      Math.abs(n) < 1e12 &&
      (!positive || n > 0) &&
      Math.abs(n * 100 - Math.round(n * 100)) < 0.0001,
    "Enter a valid amount with at most two decimal places.",
  );
  return n;
}
export function saveAccount(s, input) {
  const a = {
    ...input,
    id: input.id || uid(),
    name: input.name?.trim(),
    balance: cash(input.balance, false),
  };
  requireValue(a.name, "Name this account.");
  requireValue(
    ACCOUNT_TYPES.includes(a.type) || a.type === "Credit card",
    "Choose an account type.",
  );
  requireValue(
    !s.accounts.some((x) => x.id !== a.id && x.name === a.name),
    "Use a unique account name.",
  );
  return {
    ...s,
    accounts: s.accounts.some((x) => x.id === a.id)
      ? s.accounts.map((x) => (x.id === a.id ? a : x))
      : [...s.accounts, a],
  };
}
function applyCash(s, t, direction) {
  const deltas = {};
  if (t.type === "Transfer") {
    deltas[t.source] = -num(t.amount) * direction;
    deltas[t.destination] =
      (deltas[t.destination] || 0) + num(t.amount) * direction;
  } else {
    const id = t.sourceAccount || t.depositTo;
    deltas[id] = num(t.amount) * (t.type === "Income" ? 1 : -1) * direction;
  }
  Object.keys(deltas).forEach((id) =>
    requireValue(
      s.accounts.some((a) => a.id === id),
      "A linked account is missing. Restore the account before changing this activity.",
    ),
  );
  return {
    ...s,
    accounts: s.accounts.map((a) => ({
      ...a,
      balance: cents(num(a.balance) + (deltas[a.id] || 0)),
    })),
  };
}
export function saveTransaction(state, input) {
  let s = structuredClone(state);
  const old = s.transactions.find((t) => t.id === input.id);
  if (old) {
    s = applyCash(s, old, -1);
    s.transactions = s.transactions.filter((t) => t.id !== old.id);
  }
  const t = { ...input, id: input.id || uid(), amount: cash(input.amount) };
  requireValue(validDate(t.date), "Choose a valid activity date.");
  requireValue(Object.hasOwn(CAUSES, t.type), "Choose an activity type.");
  if (t.type === "Transfer") {
    requireValue(
      t.source && t.destination && t.source !== t.destination,
      "Choose two different accounts.",
    );
    requireValue(
      s.accounts.find((a) => a.id === t.source)?.type !== "Credit card",
      "Credit cards cannot fund transfers.",
    );
  } else {
    requireValue(
      CAUSES[t.type].includes(t.causeClass),
      "Choose the purpose of this activity.",
    );
    requireValue(
      s.accounts.some((a) => a.id === (t.sourceAccount || t.depositTo)),
      "Choose an account.",
    );
  }
  if (t.causeClass === "Goods & Services")
    requireValue(t.category?.trim(), "Choose or enter a spending category.");
  if (["Investment", "Investment Redemption"].includes(t.causeClass)) {
    requireValue(
      ASSET_TYPES.includes(t.investmentCategory),
      "Choose an investment category.",
    );
    if (t.causeClass === "Investment") validateAsset(t);
    else {
      const h = holdings(s).find(
        (h) =>
          h.category === t.investmentCategory &&
          (h.category === "Debt"
            ? h.id === t.debtIdentifier
            : h.name === assetName(t)) &&
          !h.closed,
      );
      requireValue(h, "Choose an active holding.");
      if (["Stocks", "Business"].includes(h.category))
        requireValue(
          num(t.quantity) > 0 && num(t.quantity) <= h.quantity,
          "Sale quantity must be positive and cannot exceed your holding.",
        );
      if (h.category === "Debt")
        requireValue(
          t.amount <= cents(h.value),
          "Receipt cannot exceed the amount remaining.",
        );
    }
    if (t.causeClass === "Investment" && t.investmentCategory === "Real Estate")
      requireValue(
        !holdings(s).some(
          (h) => h.category === "Real Estate" && h.name === t.propertyName,
        ),
        "Use a unique property name; duplicate property lots are ambiguous in the original.",
      );
  }
  if (t.causeClass === "Debt") {
    validateDebt(t);
    const existing = debts(s).find((d) => d.debtName === t.debtName);
    if (existing)
      requireValue(
        !existing.history &&
          existing.debtCategory === t.debtCategory &&
          num(existing.interest) === num(t.interest) &&
          String(existing.tenure || "Extended") ===
            String(t.tenure || "Extended") &&
          !!existing.emiType === !!t.emiType &&
          num(existing.emi) === num(t.emi),
        "A debt with this name has different opening records or terms. Use a distinct name.",
      );
  }
  if (t.causeClass === "Debt Repayment") {
    const d = debts(s).find((d) => d.debtName === t.debtName);
    requireValue(d && d.remaining > 0, "Choose an outstanding debt.");
    requireValue(
      t.amount <= cents(d.remaining),
      "Repayment cannot exceed the outstanding balance.",
    );
    requireValue(
      !d.emiType || t.amount === Math.min(num(d.emi), cents(d.remaining)),
      "For this debt, repayment must equal the EMI, or the final remaining amount if smaller.",
    );
    requireValue(
      num(s.accounts.find((a) => a.id === t.sourceAccount)?.balance) >=
        t.amount,
      "This account has insufficient funds for the repayment.",
    );
  }
  s = applyCash(s, t, 1);
  s.transactions.push(t);
  if (
    t.causeClass === "Goods & Services" &&
    !s.categories.some((c) => c.name === t.category)
  )
    s.categories.push({ id: uid(), name: t.category });
  validateRelationships(s);
  return s;
}
function validateDebt(d) {
  requireValue(d.debtName?.trim(), "Enter a debt name.");
  requireValue(
    ["Friendly", "Non-friendly"].includes(d.debtCategory),
    "Choose interest-free or interest-bearing.",
  );
  if (d.debtCategory !== "Friendly") {
    requireValue(
      Number.isFinite(Number(d.interest ?? d.interestRate)) &&
        num(d.interest ?? d.interestRate) >= 0 &&
        num(d.interest ?? d.interestRate) <= 1000,
      "Enter a valid annual interest rate.",
    );
    requireValue(
      num(d.tenure) > 0 && num(d.tenure) <= 100,
      "Enter a tenure in years (up to 100).",
    );
    if (d.emiType) cash(d.emi);
    const total = liabilityTotal({
      ...d,
      interest: d.interest ?? d.interestRate,
    });
    requireValue(
      Number.isFinite(total) && total < 1e12,
      "The interest and tenure produce a total beyond the supported precision.",
    );
  }
}
function validateAsset(a) {
  requireValue(assetName(a) !== "Unnamed asset", "Name this asset.");
  if (["Stocks", "Business"].includes(a.investmentCategory || a.category))
    requireValue(
      Number.isFinite(Number(a.quantity)) && num(a.quantity) > 0,
      "Enter a positive quantity.",
    );
  if ((a.investmentCategory || a.category) === "Debt")
    validateDebt({ ...a, interest: a.interest ?? a.interestRate });
}
export function saveHistorical(s, input) {
  const a = {
    ...input,
    id: input.id || uid(),
    amount: cash(input.amount ?? input.value),
  };
  requireValue(validDate(a.originalDate), "Choose the original date.");
  if (a.type === "debt") {
    validateDebt(a);
    requireValue(
      !s.historicalAssets.some(
        (x) => x.id !== a.id && x.type === "debt" && x.debtName === a.debtName,
      ) &&
        !s.transactions.some(
          (t) => t.causeClass === "Debt" && t.debtName === a.debtName,
        ),
      "Use a unique debt name.",
    );
    requireValue(
      num(a.paidTillNow) >= 0 && num(a.paidTillNow) <= liabilityTotal(a),
      "Prior payments cannot exceed total owed.",
    );
  } else {
    requireValue(
      ASSET_TYPES.includes(a.category),
      "Choose an investment category.",
    );
    validateAsset(a);
    if (a.category === "Debt")
      requireValue(
        num(a.receivedTillNow) >= 0 &&
          num(a.receivedTillNow) <=
            liabilityTotal({
              ...a,
              interest: a.interest ?? a.interestRate,
              emiType: false,
            }),
        "Prior receipts cannot exceed total receivable.",
      );
  }
  const result = {
    ...s,
    historicalAssets: s.historicalAssets.some((x) => x.id === a.id)
      ? s.historicalAssets.map((x) => (x.id === a.id ? a : x))
      : [...s.historicalAssets, a],
  };
  if (a.category === "Real Estate")
    requireValue(
      !s.historicalAssets.some(
        (x) =>
          x.id !== a.id &&
          x.category === "Real Estate" &&
          x.propertyName === a.propertyName,
      ) &&
        !s.transactions.some(
          (t) =>
            t.causeClass === "Investment" &&
            t.investmentCategory === "Real Estate" &&
            t.propertyName === a.propertyName,
        ),
      "Use a unique property name.",
    );
  validateRelationships(result);
  return result;
}
export function validateRelationships(s) {
  for (const h of holdings(s))
    requireValue(
      h.quantity >= -1e-9 && h.cost >= -0.01,
      "This change would invalidate a later sale. Edit or delete the sale first.",
    );
  for (const t of s.transactions) {
    if (t.causeClass === "Debt Repayment") {
      const d = debts(s).find((d) => d.debtName === t.debtName);
      requireValue(
        d && d.repaid <= d.total + 0.01,
        "This change would orphan or overpay a debt repayment.",
      );
    }
    if (t.causeClass === "Investment Redemption") {
      const h = holdings(s).find(
        (h) =>
          h.category === t.investmentCategory &&
          (h.category === "Debt"
            ? h.id === t.debtIdentifier
            : h.name === assetName(t)),
      );
      requireValue(h, "This change would orphan an investment redemption.");
      if (h.category === "Debt")
        requireValue(
          h.received <= h.total + 0.01,
          "This change would overpay a loan.",
        );
    }
  }
}
export function removeRecord(s, collection, id) {
  const record = s[collection].find((r) => r.id === id);
  requireValue(record, "Record no longer exists.");
  if (collection === "accounts")
    requireValue(
      !s.transactions.some((t) =>
        [t.source, t.destination, t.sourceAccount, t.depositTo].includes(id),
      ),
      "This account has activity. Keep it to preserve the ledger.",
    );
  let result = collection === "transactions" ? applyCash(s, record, -1) : s;
  result = {
    ...result,
    [collection]: result[collection].filter((r) => r.id !== id),
  };
  validateRelationships(result);
  return result;
}
export function saveBudget(s, b, month) {
  requireValue(b.name?.trim(), "Enter a category name.");
  const limit = cash(b.limit, false);
  requireValue(
    !s.budgetCategories.some((x) => x.id !== b.id && x.name === b.name.trim()),
    "This category already has a budget.",
  );
  const prior = s.budgetCategories.find((x) => x.id === b.id);
  const entry = {
    ...prior,
    ...b,
    id: b.id || uid(),
    name: b.name.trim(),
    monthlyBudgets: { ...prior?.monthlyBudgets, [month]: limit },
  };
  delete entry.limit;
  return {
    ...s,
    budgetCategories: prior
      ? s.budgetCategories.map((x) => (x.id === b.id ? entry : x))
      : [...s.budgetCategories, entry],
  };
}
export function rollover(s, id, month) {
  const b = budgets(s, month).find((b) => b.id === id),
    next = nextMonth(month),
    key = `${month}-${next}`;
  requireValue(b, "Budget not found.");
  requireValue(
    !b.rolledOverMonths?.includes(key),
    "This budget has already been rolled over.",
  );
  return {
    ...s,
    budgetCategories: s.budgetCategories.map((x) =>
      x.id !== id
        ? x
        : {
            ...x,
            monthlyBudgets: {
              ...x.monthlyBudgets,
              [next]: cents(num(x.monthlyBudgets?.[next]) + b.left),
            },
            rolledOverMonths: [...(x.rolledOverMonths || []), key],
          },
    ),
  };
}
export function copyBudgets(s, month) {
  const next = nextMonth(month);
  return {
    ...s,
    budgetCategories: s.budgetCategories.map((b) => ({
      ...b,
      monthlyBudgets: {
        ...b.monthlyBudgets,
        [next]: num(b.monthlyBudgets?.[month]),
      },
    })),
  };
}
