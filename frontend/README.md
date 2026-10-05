# frontend/ — Nyayam citizen app and admin console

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
| Motion module (W02-08) | `eslint.motion.js` (used by `eslint.config.js`); `policy/motion-lint.test.js` lints with exactly those rules and core ESLint only, so it stays fast on a cold `npm ci` | Motion only from `src/motion/`; GSAP only in `src/motion/sequences/`, loaded by dynamic `import()`; no `popLayout` or `AnimateView` (CSP); no entrance animation on `m.*` outside the module |
| Design tokens (W02-08) | `src/index.css` `@theme`; `src/design/tokens.test.js` | Text colours ≥ 4.5:1, focus ring ≥ 3:1, 44 px target, body ≥ 16 px; CSS motion tokens equal `src/motion/tokens.js` |
| Reduced motion (W02-08) | `src/motion/`; `e2e/motion.spec.js` | Device setting OR in-app toggle (footer); everything instant; same text either way (T-MO-01/03 skeletons) |

## Bundle (`npm run build && npm run bundle-report`; CI job summary)

| When | Initial JS (brotli) | Lazy | Note |
|---|---|---|---|
| 24 Sep 2026, skeleton (W01-06) | 69.3 KB | — | React + React Router |
| 25 Sep 2026, motion module (W02-08) | **78.7 KB** of 90 KB | Motion `domMax` features 25.8 KB | Async `LazyMotion`; the UX report predicted about +14 KB, measured +9.4 KB |
| 5 Oct 2026, W03-10 citizen screens (visual approval) | **86.6 KB** of 90 KB | Motion `domMax` features 25.8 KB | +7.9 KB for six screens and the shell. Route splitting saved only 1.0 KB and was not kept. Make the W05-08 journey a lazy route. |
| 5 Oct 2026, W03-10 direction 2 (visual approval) | **87.2 KB** of 90 KB | Motion features 25.8 KB; each screen after the input is a lazy chunk (0.3–1.6 KB); showroom 1.6 KB | Route splitting kept: later screens are prefetched in idle time. Showroom previews: 340 KB of JPEG in `public/review/` (prototype only). |

Headroom is **11.3 KB** for all Week 3–5 citizen code. Split routes, and keep React Flow and GSAP lazy (T-PERF-UI-01).
