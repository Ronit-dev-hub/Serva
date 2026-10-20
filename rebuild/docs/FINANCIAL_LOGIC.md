# Financial rules

## Confirmed reference
Sources: src/api/transactions.js; AddTransactionForm; TransferTransactionForm; DebtView; DebtRepaymentForm; ConsoleView; historical forms.

- Cash balances change by actual income/expense; transfer subtracts source and adds destination. Opening balances are independent of prior records.
- Monthly income = Physical Compensation + Dividend + Investment Redemption. Borrowed funds are separately disclosed. Expense = Goods & Services + Investment + Debt Repayment.
- Stocks/business: historical cost plus ALL purchases, then subtract redemptions at pooled average acquisition cost. This intentionally preserves original two-pass behavior (including later purchases); it is not FIFO or chronological realized-gain accounting. Quantities > 0 remain active. Sale proceeds change cash, not cost basis.
- Properties: first matching property name and its acquisition cost; full disposal by matching `property`. Duplicate acquisitions are rejected for new records.
- Lending: friendly principal, otherwise principal × (1 + annual rate × tenure in years), minus receipts, clamped to zero.
- Liability simple interest: same simple formula. Friendly debts have no interest.
- **User decision 2026-10-20:** EMI liabilities use annual compound interest: P × (1 + r/100)^years minus repayments. Original DebtView instead used EMI × months; DebtRepaymentForm used annual compound. Use the user-selected rule consistently. Entered EMI remains the regular payment amount; it does not drive total owed. These are contractual lifetime estimates, not accrued balances or payoff quotes.
- Historical records affect holdings/debts but never present-day cash. Prior paid/received values are opening adjustments, counted once.
- Budgets are category-name matched Goods & Services expenses by month. Copy overwrites next month's limit. Rollover adds signed unspent amount to next month once per source/destination pair (overspending reduces next month's amount).
- Preserve original currency formatter: en-US, two decimals for all 25 supported currencies. Currency selection changes display only; no conversion.

## Explicit repairs
Original budget calls omit ID argument and send undefined fields; new adapter uses valid atomic state updates. Original analysis uses lowercase types against uppercase stored types; normalize type casing. Original historical lending is omitted by investment API; include with receivedTillNow. Never replay imported transactions into already-current account balances. Original multi-write cash/ledger operations can partially fail; new local document and emulator workspace are committed atomically. Strict finite amounts, valid date-only strings, positive quantities, no overselling or overpayment. Negative opening cash balances and negative rollover budgets remain supported.

Use Number full precision in domain aggregation as reference does; round only cash deltas to cents and displayed amounts to two decimals. Reject cash amounts beyond two decimals and unsafe magnitudes. Dates are explicit local calendar YYYY-MM-DD; imported timestamps normalize by local calendar. No new FX, taxes, market prices, live bank feeds, or amortization schedule.

## Representative expectations
- Cash 1,000 → salary 2,000 → spend 125.25 → transfer 300 = source 2,574.75, destination +300; net cash 2,874.75. Transfer contributes zero monthly flow.
- Buy 10 shares at 100 and 10 at 200: cost 3,000, quantity 20. Sell 5 for 1,000: remaining cost 2,250, quantity 15, avg 150. Cash proceeds 1,000.
- Lend 10,000 at 10% for 2 years, receive 2,000: 10,000 remaining. Friendly: 8,000.
- Compound liability 10,000 at 10% for 2 years, repay 2,000: 10,100 outstanding; simple: 10,000.
- Budget 1,000 with 1,200 spent: rollover -200 into next month; duplicate rollover blocked.

## Import compatibility
JSON accepts arrays accounts, transactions, historicalAssets, categories, budgetCategories, and profile/user. Preserve original records/unknown fields. Existing balances remain snapshots. Imported dates support ISO strings, Firestore seconds/_seconds, and date-only values. Preview and confirmation precede replacement; save prior isolated document for undo. See ARCHITECTURE.md.

Final EMI repair: allow the last payment to equal the smaller remaining amount; otherwise the original fixed-EMI constraint prevents closing a debt without overpaying. New loans reject interest/tenure combinations beyond supported monetary precision.

New borrowings with the same name and identical terms aggregate as in the original. Conflicting terms or a collision with a historical opening record require a distinct name, avoiding the original silent overwrite. Original profile/password editing only wrote a Firestore field, not Firebase Auth; credential fields are omitted from migrated profile data and no plain password editor is reproduced. Contact email remains a profile field, explicitly separate from sign-in.
