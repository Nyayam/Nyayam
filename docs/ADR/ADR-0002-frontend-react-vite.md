# ADR-0002: React + TypeScript single-page app built with Vite; React Flow for the journey graph

- **Status:** Proposed
- **Date:** 2026-09-24

## Context

Two front-ends are needed: the citizen app (situation input, clarifying questions, visual journey, checklist, explanation panel) and the admin/content console (source register, editing, review, publishing). Requirements that matter: mobile-friendly, WCAG 2.1-guided accessibility (keyboard, contrast, text alternative for the visual journey), minimal text. There is no SEO requirement — journeys are personalised and not meant to be indexed. The team's earlier proposals used React.

## Options considered

| Option | For | Against |
|---|---|---|
| **A. React + TypeScript + Vite SPA** | Simple static build served behind the API's reverse proxy; fast dev server; large ecosystem; matches likely team familiarity | Client-side rendering only (acceptable; no SEO need) |
| B. Next.js | SSR/SSG, file routing | Adds a Node server layer beside FastAPI, or forces static export anyway; server components add concepts the team does not need |
| C. Server-rendered templates (Jinja + htmx) | Very little JavaScript; accessible by default | Interactive journey graph and the admin editor are awkward; weaker fit with team skills |
| D. Mobile app | — | Out of scope (report §29 future) |

Journey visualisation options: React Flow (`@xyflow/react`), Mermaid, D3, custom SVG. React Flow gives pan/zoom, custom node components and layout hooks with little code; Mermaid renders static diagrams with poor accessibility; D3 is powerful but slow to build with.

## Decision

**Option A**, with:
- **React Flow** for the *flow* view, laid out top-to-bottom with a deterministic layout (dagre/elk).
- An **ordered, accessible list/timeline view as the default** view; the graph is an alternative view. The list is the text alternative required by WCAG and works on small screens.
- TypeScript types generated from the backend OpenAPI document.
- UI kit: a headless, accessible component library (Radix primitives or React Aria) plus plain CSS modules/Tailwind — final choice by the frontend owner in Week 1.

## Reason

No SEO need removes Next.js's main benefit; a static SPA is the simplest deployable. Making the list view primary turns the accessibility requirement into a design decision instead of a late retrofit.

## Trade-offs

- SPA first load is heavier; mitigated by code-splitting the admin console and React Flow out of the citizen critical path.
- React Flow graphs are not screen-reader friendly by themselves — hence the list view is primary and the graph is `aria-hidden` with a link to the list.

## Consequences

- One repository folder `frontend/` with two route trees (`/` citizen, `/admin` console) and role-gated admin routes.
- Test stack: Vitest + React Testing Library, Playwright for end-to-end, axe-core for automated accessibility checks.
