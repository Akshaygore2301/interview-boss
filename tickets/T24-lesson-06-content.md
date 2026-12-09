---
id: T24
title: L06 Authentication and authorization - content
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Write the Lesson `authentication-and-authorization` following `docs/lesson-authoring.md`.

## Covers

- Authentication (who are you) vs authorization (what may you do)
- Password hashing, never storing plain passwords
- Sessions with cookies vs JWTs
- OAuth and 'Sign in with Google', briefly
- 401 vs 403
- Code: login route and an auth middleware

## Analogy

Suggested: Showing your ID at the building entrance (authentication) vs your keycard opening only some doors (authorization). Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/authentication-and-authorization.mdx` and `src/analogies/authentication-and-authorization/`. Embed the Simulation from `@/simulations/authentication-and-authorization` (T25 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
