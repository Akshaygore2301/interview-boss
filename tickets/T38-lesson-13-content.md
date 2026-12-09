---
id: T38
title: L13 Polling vs SSE vs WebSockets - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `real-time-communication` following `docs/lesson-authoring.md`.

## Covers

- Why plain HTTP is not real-time: the server cannot speak first
- Short polling, long polling
- Server-Sent Events
- WebSockets
- Choosing between them; scaling many open connections

## Analogy

Suggested: Asking 'are we there yet?' every minute, vs the driver announcing stops, vs a two-way walkie-talkie. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/real-time-communication.mdx` and `src/analogies/real-time-communication/`. Embed the Simulation from `@/simulations/real-time-communication` (T39 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
