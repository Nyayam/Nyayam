# ADR-0002: React + JavaScript/JSX single-page app built with Vite; React Flow as an accessible secondary journey map

> Original title (feasibility sprint): "React + TypeScript single-page app built with Vite; React Flow for the journey graph". Revised 24 Sep 2026: see *Revision* below.

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24 (proposed); revised and accepted 2026-09-24

## Revision — 24 September 2026 (approved implementation baseline)

The approved baseline changes three points of the original decision. The options analysis below is kept as the historical record.

1. **Language: JavaScript/JSX, no TypeScript** (DEC-040). Compensating controls: Pydantic/OpenAPI remains the contract; one API client module validates every response with **Zod**; the contract-fixture test **T-API-05** replaces T-API-02 (generated TypeScript client); ESLint with `react-hooks` and `jsx-a11y`; JSDoc for editor hints only (DEC-041). Source: [PRE_IMPLEMENTATION_BASELINE.md](../PRE_IMPLEMENTATION_BASELINE.md) §3.
2. **Styling and motion:** Tailwind CSS. Framer Motion is the default motion system behind one module. **GSAP is allowed only for approved complex sequences**, lazy-loaded and confined to `src/motion/sequences/`. `AnimatePresence mode="popLayout"` and Motion `AnimateView` are banned because they inject `<style>` elements (CSP). No Canvas/WebGL/3D in the baseline (DEC-042, DEC-044; [INTERACTIVE_UX_FEASIBILITY_REPORT.md](../INTERACTIVE_UX_FEASIBILITY_REPORT.md)). *5 Oct 2026:* this remains the rule for the core layer; an isolated Advanced Visualization Layer is governed by DEC-056 and [ADR-0013](ADR-0013-advanced-visualization-layer.md), which supersede DEC-044 once the team confirms them at the next iteration review (approved by Swastik Singh, WS2 lead; pending team confirmation), without changing this ADR's decision.
3. **React Flow accessibility:** the original plan (`aria-hidden` wrapper around the graph) **fails axe** (`aria-hidden-focus`), because React Flow keeps focusable elements inside it (UX report §6.3). The map is now a **secondary, lazy-loaded** view with accessible node labels, visible focus styles and a "skip map" link, and **no `aria-hidden` wrapper**. The list/timeline stays the primary view and the phone default (DEC-043).
4. **Headless components:** the planned Radix/React Aria choice was tested in W1. Both break the unchanged strict CSP. The skeleton uses native HTML primitives (`<dialog>`, `<button aria-expanded>`, native radio groups) (DEC-049; [evidence/headless-ui-csp/](../evidence/headless-ui-csp/README.md)).

## Context

Two front-ends are needed: the citizen app (situation input, clarifying questions, visual journey, checklist, explanation panel) and the admin/content console (source register, editing, review, publishing). Requirements that matter: mobile-friendly, WCAG 2.1-guided accessibility (keyboard, contrast, text alternative for the visual journey), minimal text. There is no SEO requirement — journeys are personalised and not meant to be indexed. The team's earlier proposals used React.

## Options considered

| Option | For | Against |
|---|---|---|
| **A. React + TypeScript + Vite SPA** *(adopted as React + JavaScript/JSX + Vite, see Revision)* | Simple static build served behind the API's reverse proxy; fast dev server; large ecosystem; matches likely team familiarity | Client-side rendering only (acceptable; no SEO need) |
| B. Next.js | SSR/SSG, file routing | Adds a Node server layer beside FastAPI, or forces static export anyway; server components add concepts the team does not need |
| C. Server-rendered templates (Jinja + htmx) | Very little JavaScript; accessible by default | Interactive journey graph and the admin editor are awkward; weaker fit with team skills |
| D. Mobile app | — | Out of scope (report §29 future) |

Journey visualisation options: React Flow (`@xyflow/react`), Mermaid, D3, custom SVG. React Flow gives pan/zoom, custom node components and layout hooks with little code; Mermaid renders static diagrams with poor accessibility; D3 is powerful but slow to build with.

## Decision

**Option A**, with:
- **React Flow** for the *flow* view, laid out top-to-bottom with a deterministic layout (dagre/elk).
- An **ordered, accessible list/timeline view as the default** view; the graph is an alternative view. The list is the text alternative required by WCAG and works on small screens.
- ~~TypeScript types generated from the backend OpenAPI document.~~ *Revised:* Zod-validated API client + contract-fixture test T-API-05 (see Revision).
- UI kit: ~~a headless, accessible component library (Radix primitives or React Aria) plus plain CSS modules/Tailwind — final choice by the frontend owner in Week 1.~~ *Revised:* Tailwind CSS + native accessible HTML primitives (DEC-049).

## Reason

No SEO need removes Next.js's main benefit; a static SPA is the simplest deployable. Making the list view primary turns the accessibility requirement into a design decision instead of a late retrofit.

## Trade-offs

- SPA first load is heavier; mitigated by code-splitting the admin console and React Flow out of the citizen critical path.
- React Flow graphs are not screen-reader friendly by themselves — hence the list view is primary. ~~The graph is `aria-hidden` with a link to the list.~~ *Revised:* the graph has accessible node labels, visible focus and a skip link, with no `aria-hidden` wrapper (DEC-043).

## Consequences

- One repository folder `frontend/` with two route trees (`/` citizen, `/admin` console) and role-gated admin routes.
- Test stack: Vitest + React Testing Library, Playwright for end-to-end, axe-core for automated accessibility checks.
