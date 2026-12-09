---
id: T39
title: L13 Polling vs SSE vs WebSockets - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `real-time-communication` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A chat app with a mode switch: short polling, long polling, SSE, WebSockets. A timeline shows requests and messages over time, counting wasted requests.

## Break it

- **Connection drops**: the client reconnects and catches up.
- **10,000 users**: the open-connection count on the server climbs.

## Scope

Only edit `src/simulations/real-time-communication/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
