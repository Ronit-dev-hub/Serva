# Serva · money, in perspective

A separate rebuild of Serva for a quick monthly check-in, connected cash accounts, budgets, investments, money lent, and debts. The original application is unchanged outside `rebuild/`.

## Run

Requires Node 22+ and npm. From the repository root:

```bash
cd rebuild
npm ci
npm run dev
```

Open [localhost:4173](http://localhost:4173). The original CRA entry point remains at port 3000, with its original manifest and configuration. `npm run build` writes only `rebuild/dist`; `npm run preview` serves that build on 4174. No nested Git repository or deployment.

The rebuild starts with an empty personal workspace. Add accounts using **current balances**, then bring existing holdings/debts using **Add existing**. Record subsequent cash movements with **Add activity**. **Explore a demo** opens a separately stored, explicitly fictional workspace.

## What works

- Account creation, editing, reconciliation and linked activity; bank, cash, trading and e-wallet types.
- Salary/work income, dividends/rent, spending, transfers, investment purchases and sales, borrowing and debt repayment.
- Stocks/business pooled cost and quantities, full property sales, interest-free/simple-interest lending and partial receipts.
- Historical investments/debts, prior payments, active/closed histories, related activity, edits and protected deletion.
- Monthly category budgets, signed rollover once per period, copying limits, unbudgeted spending.
- Search, account/type filters, monthly/all-date/custom-date activity, period totals, allocation and flow comparisons.
- Currency/profile settings, category suggestions, JSON export/import preview, immediate Undo and durable pre-import backup.
- Optional Firebase Auth and isolated emulator persistence; authenticated read-only import of original Firestore collections.

## Storage and safe migration

Local mode stores a versioned document in this origin's browser localStorage under `serva.rebuild.v1.personal`. Demo uses `.demo`. These are unencrypted, device-specific workspaces; they do not share the original app’s storage or authenticate access to a shared device. Clearing browser data removes them. Export JSON backups from **Settings & data**.

For existing data, use **Import JSON** with a document containing any of `accounts`, `transactions`, `historicalAssets`, `categories`, `budgetCategories`, and `profile` (or legacy `user`). IDs and relationships must be included. The adapter supports original field names, lowercase transaction types, ISO/date-only values and Firestore timestamp objects (`seconds` or `_seconds`). Unknown financial fields are retained. Credential fields in profile/user are omitted; the original UI's plain profile password field is deliberately not reproduced.

Import shows counts and requires confirmation before replacing the isolated workspace. Balances are imported as current snapshots: old transactions are never replayed. The prior raw local workspace is retained in `.before-import` and can be downloaded from Settings even after reload; **Undo** restores the previous state immediately in the same session. A corrupt local document is preserved and can be downloaded before a repaired backup is imported. Neither path writes to the original database.

Read [financial rules](docs/FINANCIAL_LOGIC.md) before comparing balances. EMI debts use **annual compound interest**, as explicitly selected during this rebuild. Holdings use acquisition cost, not current market prices. Receivables and liabilities include full-tenure contractual interest; they are not today’s settlement quotes. No FX conversion is performed. Review a safe export copy before using this for real decisions.

## Optional Firebase emulator

No Firebase connection is made by default. To use isolated Auth and Firestore:

1. Copy `.env.example` to `.env` inside `rebuild/` (ignored by Git), keeping the `demo-serva-rebuild` project and `VITE_FIREBASE_EMULATORS=true`.
2. With Java 21+ available, run `npm run emulators` from `rebuild/`. First launch downloads the emulator. Auth uses 9099, Firestore 8080; other reserved ports are 4400, 4500 and 9150.
3. Restart `npm run dev`, then open Settings → **Connect emulator**. Create a synthetic emulator account or sign in to one.
4. Records live in `users/{uid}/rebuildWorkspaces/main`. Rules permit only that authenticated UID. Ledger and balances are saved as one Firestore transaction with revision checks. A workspace must fit Firestore’s 1 MiB document limit; large ledgers should use local mode/export until a collection-level adapter is implemented.

Emulators are ephemeral by default. To preserve synthetic emulator state across restarts, run the CLI directly with `--import=.firebase/emulator-data --export-on-exit=.firebase/emulator-data`; this directory is ignored. Sign-in is memory-only; after browser reload, reconnect to access your emulator workspace. Local workspaces remain separate.

### Read-only import from the original account

Instead set your original project's **public web Firebase config** in `.env`: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_EMULATORS=false`. Restart Vite. Settings → **Connect read-only account** signs in with your existing Firebase email/password and queries only user-scoped original collections plus your profile. You preview the resulting snapshot before importing into local storage. The production adapter contains no production write path and does not create production accounts. Original project rules and credentials remain necessary; no admin credentials belong in this client. Production credentials/services were not used during development.

## Verification

```bash
npm test                 # pure finance / compatibility / persistence regressions
npm run lint
npm run build
npm run format:check
# Browser suite starts its frontend on 4173 if needed:
npm run test:e2e          # Chrome desktop + mobile journeys and axe A/AA checks
# With emulators running:
npm run test:emulator     # synthetic Auth, Firestore and authorization checks
```

Browser tests default to `/opt/google/chrome/chrome`; set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` for your Chrome/Chromium installation. Test output and screenshots are ignored. No separate type checker is configured: this retains the original JavaScript/React approach; lint, build, domain regressions and browser checks are the verification gates.

To repeat the Firebase UI journey, start another server with emulator variables on 4175:

```bash
VITE_FIREBASE_API_KEY=demo-api-key VITE_FIREBASE_AUTH_DOMAIN=demo-serva-rebuild.firebaseapp.com VITE_FIREBASE_PROJECT_ID=demo-serva-rebuild VITE_FIREBASE_EMULATORS=true npm run dev -- --port 4175
npm run test:firebase-ui
```

All test data is synthetic. Tests never contact the original project.

## Continue development

Start with [HANDOFF](docs/HANDOFF.md), [PLAN](docs/PLAN.md), and [PROGRESS](docs/PROGRESS.md). [PRODUCT](docs/PRODUCT.md) maps original capabilities; [ARCHITECTURE](docs/ARCHITECTURE.md) records storage and design decisions. Inspect branch/status/history before editing. Work only inside `rebuild/`. Commits and normal pushes are authorized only on the dedicated rebuild branch; no default-branch writes, merges, force-pushes, history rewrites or deployment.
