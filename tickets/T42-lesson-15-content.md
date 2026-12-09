---
id: T42
title: L15 Backend security - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `backend-security` following `docs/lesson-authoring.md`.

## Covers

- Why security is part of the design, not an add-on
- Injection (SQL), XSS, CSRF
- Secrets management, HTTPS everywhere
- Rate limiting and brute force
- CORS, least privilege, input validation
- Code: parameterized query vs string concatenation

## Analogy

Suggested: Locks, a doorman, and not leaving keys under the mat. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/backend-security.mdx` and `src/analogies/backend-security/`. Embed the Simulation from `@/simulations/backend-security` (T43 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
