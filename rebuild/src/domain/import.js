import {
  emptyState,
  dateKey,
  validDate,
  CURRENCIES,
  CAUSES,
  ACCOUNT_TYPES,
  ASSET_TYPES,
} from "./finance.js";
const collections = [
  "accounts",
  "transactions",
  "historicalAssets",
  "categories",
  "budgetCategories",
];
export function importSnapshot(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw Error("Expected a Serva JSON object.");
  if (!collections.some((k) => Array.isArray(raw[k])))
    throw Error("No recognized Serva collections found.");
  const s = {
    ...emptyState(),
    ...raw,
    ...(raw.user ? { user: { ...raw.user } } : {}),
    profile: { ...emptyState().profile, ...(raw.profile || raw.user) },
  };
  // Profile passwords were erroneously writable in the original UI; they are not financial data.
  for (const profile of [s.profile, s.user])
    if (profile && typeof profile === "object") {
      for (const key of ["password", "accessToken", "refreshToken", "idToken"])
        delete profile[key];
    }
  if (raw.version && raw.version !== 1)
    throw Error("Unsupported backup version.");
  if (!CURRENCIES.includes(s.profile.currency))
    throw Error("Unsupported currency.");
  for (const k of collections) {
    if (raw[k] !== undefined && !Array.isArray(raw[k]))
      throw Error(`${k} must be an array.`);
    const seen = new Set();
    s[k] = (raw[k] || []).map((r, i) => {
      if (!r || typeof r !== "object" || Array.isArray(r))
        throw Error(`Invalid ${k} record ${i + 1}.`);
      const id = String(r.id || `import-${k}-${i}`);
      if (seen.has(id)) throw Error(`Duplicate IDs in ${k}.`);
      seen.add(id);
      const item = { ...r, id };
      for (const key of [
        "balance",
        "amount",
        "value",
        "quantity",
        "paidTillNow",
        "receivedTillNow",
        "interest",
        "interestRate",
        "emi",
      ])
        if (item[key] !== undefined && item[key] !== "") {
          if (
            !Number.isFinite(Number(item[key])) ||
            Math.abs(Number(item[key])) >= 1e12
          )
            throw Error(`Invalid ${key} in ${k} record ${i + 1}.`);
        }
      if (
        k === "accounts" &&
        (!r.name || ![...ACCOUNT_TYPES, "Credit card"].includes(r.type))
      )
        throw Error("An account has an unsupported type or missing name.");
      if (k === "transactions") {
        item.type = String(r.type || r.transactionType).replace(/^./, (x) =>
          x.toUpperCase(),
        );
        if (!Object.hasOwn(CAUSES, item.type))
          throw Error("An activity has an unsupported type.");
        if (
          item.type !== "Transfer" &&
          !CAUSES[item.type].includes(item.causeClass)
        )
          throw Error("An activity has an unsupported purpose.");
        if (!(Number(item.amount) > 0))
          throw Error("Activity amounts must be positive.");
        item.date = dateKey(r.date);
        if (!validDate(item.date)) throw Error("Invalid activity date.");
      }
      if (item.originalDate) {
        item.originalDate = dateKey(item.originalDate);
        if (!validDate(item.originalDate))
          throw Error("Invalid historical date.");
      }
      if (
        k === "historicalAssets" &&
        r.type !== "debt" &&
        !ASSET_TYPES.includes(r.category)
      )
        throw Error("An historical asset has an unsupported category.");
      if (k === "budgetCategories")
        for (const [month, amount] of Object.entries(r.monthlyBudgets || {}))
          if (
            !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
            !Number.isFinite(Number(amount))
          )
            throw Error("Invalid monthly budget.");
      return item;
    });
  }
  for (const t of s.transactions) {
    const ids =
      t.type === "Transfer"
        ? [t.source, t.destination]
        : [t.sourceAccount || t.depositTo];
    if (ids.some((id) => !s.accounts.some((a) => a.id === id)))
      throw Error(
        "An activity references a missing account. Include all linked accounts in the export.",
      );
  }
  return s;
}
export function exportText(s) {
  return JSON.stringify(
    { ...s, exportedAt: new Date().toISOString() },
    null,
    2,
  );
}
