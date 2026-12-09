---
id: T22
title: L05 Middleware - content
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Write the Lesson `middleware` following `docs/lesson-authoring.md`.

## Covers

- What middleware is: code that runs before (and after) the controller
- Common middleware: logging, body parsing, auth, rate limiting, error handling
- Why order matters
- Code: writing and ordering Express middleware

## Analogy

Suggested: Airport checkpoints: check-in, security, passport control, in a fixed order, and any one can turn you back. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/middleware.mdx` and `src/analogies/middleware/`. Embed the Simulation from `@/simulations/middleware` (T23 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
