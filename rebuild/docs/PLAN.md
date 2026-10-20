# Plan

1. [x] Read source, map capabilities, record financial discrepancies, create isolated branch.
2. [x] Resolve material EMI ambiguity: annual compounding selected by user.
3. [ ] Pure financial engine, import/export compatibility and isolated persistence; regression cases.
4. [ ] Complete accounts, transaction types, holdings/debts, historical records, editing/recovery.
5. [ ] Monthly budgets, copy/rollover, overview/analysis, settings and profile.
6. [ ] Optional Firebase auth/data integration without production writes.
7. [ ] Build/lint/tests, desktop/mobile browser QA, capability audit.
8. [ ] Final docs, incremental commits and verified branch push.

Acceptance: all meaningful source capabilities mapped; cash changes and ledger persisted together; sale/repayment relationships validated; original files unchanged; data import reversible; no demo numbers in personal mode; docs and run commands accurate. Git operations only on authorized branch; stage explicit rebuild paths and exclude dependencies, build output, databases and .env. No live DB migration.
