# src/motion/sequences/ — approved complex sequences only

GSAP may be imported **only** in this folder (ESLint `no-restricted-imports`). Other code may reach a sequence **only** with a dynamic `import()`. A static import of anything here is a lint error, so GSAP never enters the initial bundle (T-PERF-UI-01).

A sequence belongs here only if all of the following hold:

1. It is on the approved list: the Explain class, M1 ("Show how this connects"), after Gate 4 and the comprehension study decision (MEP §11.4, UX constraint C11).
2. It genuinely needs scrubbing, reversal, SVG path choreography or pinned scroll that Framer Motion or CSS cannot do.
3. It is citizen-triggered, ≤ 5 beats of 350–450 ms, and under reduced motion becomes a manual Next/Previous step-through.
4. It carries no information that is absent from the text (UX constraint C3).

GSAP is **not** a dependency yet. It is added with the first approved sequence, with its licence recorded.
