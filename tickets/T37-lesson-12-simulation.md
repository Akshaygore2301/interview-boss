---
id: T37
title: L12 Webhooks - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `webhooks` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A payment provider and your app. Polling mode: your app asks every few seconds, mostly getting 'not yet'. Webhook mode: the provider calls your endpoint once when the payment succeeds.

## Break it

- **Your server is down**: the provider retries with backoff.
- **Forged webhook**: no valid signature, rejected.
- **Duplicate delivery**: without an idempotency check the order ships twice.

## Scope

Only edit `src/simulations/webhooks/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
