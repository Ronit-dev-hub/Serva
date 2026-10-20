# Architecture

React retained; Vite replaces CRA only inside rebuild for an independent, faster entry point and small dependency set. Original React 18 component logic is ported into pure domain modules, not shared mutable files. No nested Git repository.

- src/domain/: pure financial selectors, immutable mutations, validation, import compatibility.
- src/data/: isolated browser storage, optional Firebase adapter.
- src/: React presentation and design tokens.
- tests/: Node domain regression and browser journey tests.

Local workspace persists one versioned JSON document under serva.rebuild.v1 on localhost:4173. Fictional demo has a separate key. Original localhost:3000 and Firebase data are untouched. Local storage is device/browser specific and is not encrypted; use on a trusted device, export backups. Writes fail visibly; no silent resetting corrupt data. Optimistic concurrency revision check rejects stale tab writes.

Optional Firebase adapter uses env configuration (never original hardcoded project config). Emulator-only writes: one users/{uid}/rebuildWorkspaces/main document with scoped security rules and Firebase Auth. Hosted source import uses Auth and collection queries only, with no write API in that adapter. Original password/profile behavior is represented without contacting production automatically. Cloud import requires user-provided config and deliberate sign-in; credentials are never stored in the workspace document.

Design: dark forest navigation, warm paper canvas, restrained green, amber attention states, tabular monetary figures, strong typographic hierarchy. Responsive sidebar becomes a mobile top nav; native dialog focus handling, semantic labels, visible keyboard focus, readable table overflow.

No external fonts, analytics, market requests, or decorative image dependencies. No live deployment.
