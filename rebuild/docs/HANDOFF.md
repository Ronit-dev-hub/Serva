# Resume guide

1. Read applicable repository instructions, PLAN.md and PROGRESS.md.
2. Inspect `git branch --show-current`, `git status --short`, `git log -5 --oneline`.
3. Consult PRODUCT, FINANCIAL_LOGIC and ARCHITECTURE for the capability map and rules.

## State and boundaries

Branch: rebuild/young-professionals. Original baseline adb9895. Assessment checkpoint e5e8a7e; use Git history for later checkpoints. Entire implementation is in rebuild/. Original source, configuration, manifest and lockfile must remain untouched. No live DB writes/migrations or deployment. User authorized this branch, local commits and normal pushes to existing origin only. A first push was blocked by automatic approval review; the rejection and safe next steps are in PROGRESS.

App and domain implementation are complete. All 12 desktop/mobile checks pass, including extended business/property/lending/import and corrupt-state recovery. Emulator API and actual UI journeys pass. Seventeen Node regressions pass. Lint and build pass. Exact financial decision: EMI liability = principal × (1 + annual rate)^years − repayments. No unresolved financial ambiguity.

## Commands (from rebuild/)

- `npm ci`; `npm run dev` → localhost:4173; original remains on 3000.
- `npm test`; `npm run lint`; `npm run build`; `npm run format:check`.
- `npm run test:e2e` manages a dev server if none is running; installed Chrome path is configurable.
- `npm run emulators` → demo-serva-rebuild only; `npm run test:emulator` for synthetic authorization tests.
- `npm run test:firebase-ui` manages an emulator-configured frontend on 4175; Auth/Firestore emulators must already run. README explains env and Java prerequisites.

## Exact next actions

1. Browser verification and screenshot review are complete; rerun only if changes warrant it.
2. Format source/tests, run all verification gates and refresh PLAN/PROGRESS.
3. Review/stage explicit rebuild paths; commit app milestone. Confirm no original changes and no sensitive/generated files staged.
4. Present evidence of the attachment's explicit branch-push authorization to approval review when attempting the final push. Never bypass a rejection. If still rejected, ask user to confirm the exact remote/branch with the concrete local commits ready.
5. Finalize handoff with latest known implementation checkpoint and verified Git status. Do not embed a document's own commit hash in itself.
