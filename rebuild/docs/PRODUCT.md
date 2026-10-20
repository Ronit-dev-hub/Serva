# Serva product

Serva connects five areas: income, consumption, investments, liabilities, and the cash accounts funding them. Target: working professionals needing a quick monthly check-in and a complete financial record.

## Evidence and capability map
| Existing capability / evidence | Rebuilt location |
| --- | --- |
| ConsoleView monthly income, expenses, budgets, copy, signed rollover | Overview + Budgets |
| Account types, opening balances, edit, account transactions | Accounts + filtered Activity |
| Salary / compensation, dividend / property rent | Add activity → Money in |
| Goods & Services, user categories | Add activity → Spending; Budgets |
| Own-account transfer (no credit card source) | Add activity → Transfer |
| Stocks and business equity, weighted average cost, partial sale | Investments + buy/sell activity |
| Property purchase, historical property, full disposal | Investments + buy/sell activity |
| Friendly and simple-interest money lent, partial receipts | Investments → Money lent |
| Friendly, simple, and EMI borrowing; repayments | Debts |
| Historical assets and liabilities with prior payments | Investments / Debts → Add existing |
| Active / cleared investment and debt histories | Investments / Debts → Include closed; Activity |
| Category management and monthly limits | Budgets + Settings categories |
| Currency and user profile | Settings |
| Firebase email/password sign-in, signup, profile, user-scoped collections | Optional Firebase emulator workspace; safe read-only cloud snapshot importer |
| Analysis / visualizations | Overview cash-flow comparison, spending breakdown, holdings allocation |
| Documentation / feedback | In-app Guide; issue link in Settings |

The old source has no functioning Electron bridge despite README/SECURITY claims. Real persistence is Firebase. No encryption claim carries into the local rebuild. Investments are cost basis / contractual receipts, not market valuations. Borrowing is excluded from income; transfers excluded from income and expense.

## Experience
An editorial, calm green-and-ivory interface. Overview answers: what is available, where this month's cash went, what budgets need attention. Activity is the full searchable ledger. Other pages group decisions, not transaction subtype forms. Empty personal workspace is the default; optional fictional demo is isolated and explicitly labeled.

## Boundaries
Original source is read-only. All implementation lives in rebuild/. No live database writes or migrations. Preserve unknown imported fields. User explicitly authorized branch rebuild/young-professionals, incremental commits and pushes to existing origin, never default-branch pushes, force pushes, merges, or deployment.
