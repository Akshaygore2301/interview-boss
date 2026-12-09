---
id: T36
title: L12 Webhooks - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `webhooks` following `docs/lesson-authoring.md`.

## Covers

- The problem: knowing when something happened in another system
- Polling vs webhooks
- Verifying webhook signatures
- Retries and duplicate deliveries, idempotency keys
- Code: an Express webhook endpoint with signature check

## Analogy

Suggested: Checking the front door every minute vs a doorbell. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/webhooks.mdx` and `src/analogies/webhooks/`. Embed the Simulation from `@/simulations/webhooks` (T37 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
