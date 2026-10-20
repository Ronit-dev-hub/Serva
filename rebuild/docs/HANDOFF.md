# Resume guide

Read applicable repository instructions, PLAN.md and PROGRESS.md; inspect branch, status and recent Git history before editing. Consult PRODUCT.md for capability mapping, FINANCIAL_LOGIC.md for calculations, and ARCHITECTURE.md for design/storage decisions.

## Current state

The working rebuild is complete. Branch: `rebuild/young-professionals`, tracking `origin/rebuild/young-professionals`. Implementation checkpoint: `92ae4c5` (assessment: `e5e8a7e`), pushed successfully to existing origin. Use `git log` for subsequent handoff/documentation commits. Original baseline: `adb9895`. A Git comparison confirmed zero changes outside rebuild/.

All main workflows, isolated persistence, import/export/recovery, original capability mapping and financial rules are implemented. EMI liabilities consistently use annual compounding, explicitly selected by the user. No unresolved financial question. Seventeen domain regressions, twelve desktop/mobile browser checks, lint, build and format checks pass. Emulator API/security tests and actual React signup/save/reconnect journey pass. Screenshots reviewed at 1440px and 390px.

## Run and verify (from rebuild/)

- `npm ci`; `npm run dev` → localhost:4173. Original CRA entry point remains at 3000.
- `npm test`; `npm run lint`; `npm run build`; `npm run format:check`.
- `npm run test:e2e` manages its frontend server if needed; override installed Chrome path through PLAYWRIGHT_CHROMIUM_EXECUTABLE.
- `npm run emulators` → demo-serva-rebuild only. With emulators running, `npm run test:emulator` and `npm run test:firebase-ui`.
- README contains Java prerequisites, optional emulator env, read-only original-account import, and backup/migration instructions.

## Boundaries and limitations

All implementation stays inside rebuild/. Original source/configuration/manifest/lockfile remain read-only. No production database writes, migrations or deployment. User authorized this dedicated branch, incremental commits and normal origin pushes only; no default-branch push, merge, force-push or history rewrite.

Personal and fictional demo data have separate browser keys. Local storage is unencrypted and device-specific. Firebase is optional; production access is read-only import and was not tested with real credentials. Emulator auth is memory-only; reconnect after reload. Emulator data is ephemeral unless exported, and each workspace document has a 1 MiB limit. Monetary summaries state acquisition-cost or full-contract interest basis, without market data or FX.

## Next actions

No unfinished source changes or required implementation tasks. Open localhost:4173; explore the explicitly fictional demo or add accounts to the empty personal workspace. Before bringing real data across, export a safe copy and review the documented financial conventions. Re-run appropriate checks only when further changes justify them. Review PROGRESS for the final Git/push outcome.
