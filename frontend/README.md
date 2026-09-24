# frontend/ — KanoonSetu citizen app and admin console

Owner: WS1. Stack (DEC-040…DEC-049): React 19 · **JavaScript/JSX (no TypeScript)** · Vite 8 · Tailwind CSS 4 · React Router 7 · ESLint (react-hooks, jsx-a11y) · Vitest + Testing Library · Playwright (installed Chrome).

## Status (W01-06 skeleton)

The app shell has three parts:
- a skip link;
- the header, main and footer landmarks;
- the approved disclaimer (report §18.1) on every page.

There are two routes: `/` (foundation page) and a not-found page. **No journey UI yet**: the situation flow starts in W03 from [docs/design/WIREFRAMES.md](../docs/design/WIREFRAMES.md).

Not installed yet, because they belong to later tasks:

| Library | Arrives with |
|---|---|
| Framer Motion and GSAP | Motion module, W02-08 |
| Zod | API client, W03-11 |
| React Flow | Secondary map, W06-05 |
| A headless component library | Not used: native HTML primitives, per DEC-049 |

## Commands

```bash
npm ci
npm run dev        # http://127.0.0.1:5173 (dev server; no CSP, because hot reload injects styles)
npm run lint       # ESLint, incl. jsx-a11y
npm test           # Vitest: components + repository policy
npm run build      # production build
npm run e2e        # Playwright: builds, serves with the production CSP, desktop + 360 px phone
```

## Guards

| Guard | Where | Rule |
|---|---|---|
| Repository policy | `policy/repo-policy.test.js` | No `.ts`/`.tsx`, no `typescript` or `@types/*` dependency, no `tsconfig` (C8); no hosted-AI SDKs (C3); no external URLs in `index.html` or sources (C6). Verified to fail on a planted remote-font link. |
| Production CSP | `vite.config.js` → `preview.headers` | The exact policy from SECURITY_SPECIFICATION §8; `e2e/smoke.spec.js` fails on any `securitypolicyviolation` |
| Local-only | `e2e/smoke.spec.js` | Fails if the page requests anything outside its own origin (precursor of T-OFF-04) |
| Accessibility | ESLint `jsx-a11y`; e2e keyboard/skip-link test; 360 px no-horizontal-scroll test | Constraint C7 |

## Bundle (measured 24 Sep 2026, skeleton)

Initial JS: **69.3 KB brotli** (80.1 KB gzip); CSS 2.0 KB brotli. The citizen budget is ≤ 90 KB brotli (DEC-048). React + React Router already use most of it, so motion and application code must be budgeted carefully. Carried to Week 2: see `docs/status/W01_STATUS.md`.
