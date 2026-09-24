# Evidence: headless UI libraries under the strict CSP (24 Sep 2026, W01-06)

This folder supports [DECISIONS.md](../../DECISIONS.md) DEC-049.

**Question.** The approved plan (T6) was to pick either Radix UI or React Aria Components in Week 1. Does either one work under the **unchanged** production CSP from SECURITY_SPECIFICATION §8 (`style-src 'self'`)?

**Method.** `csp.mjs` serves two minimal Vite production builds, one per library. Each page has a button and a modal dialog (the citation-dialog pattern). They are served under:
- `strict`: the production CSP exactly;
- `nonce`: `style-src 'self' 'nonce-…'` plus `<meta name="csp-nonce">`.

Installed Chrome (Playwright, touch enabled) opens and closes the dialog while `securitypolicyviolation` events are counted. Versions are in `versions.txt`.

**Results** (`results.txt`):

| Library | strict CSP | with nonce | Source of the injected `<style>` |
|---|---|---|---|
| React Aria Components 1.21.1 | 1 `style-src-elem` violation | **0** | `react-aria/…/interactions/usePress` (every pressable), which reads `<meta name="csp-nonce">` |
| Radix UI 1.6.7 | 1 `style-src-elem` violation | 1 | `react-remove-scroll` → `react-style-singleton` (dialog scroll lock), which does not read the meta nonce |

Both dialogs still worked. The violation blocks only the injected style rule, but the project's E2E rule treats **any** CSP violation as a failure (constraint C6).

**Conclusion recorded in DEC-049.** Neither library satisfies C6 as-is. The skeleton therefore uses native HTML primitives. React Aria Components is the candidate if a library becomes necessary, adopted only together with an ADR for a per-response nonce.

To re-run in a scratch folder: `npm install radix-ui react-aria-components react react-dom && npm install -D vite@8 @vitejs/plugin-react playwright@1.63`, copy these files, then run `npx vite build && node csp.mjs`.
