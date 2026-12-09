---
id: T16
title: L02 HTTP and network protocols - content
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Write the Lesson `http-and-protocols` following `docs/lesson-authoring.md`.

## Covers

- TCP vs UDP, and the three-way handshake
- HTTP requests and responses: methods, status codes, headers
- HTTPS and the TLS handshake, in plain words
- HTTP/1.1 vs HTTP/2 vs HTTP/3

## Analogy

Suggested: TCP as a phone call (you know the other side heard you), UDP as shouting postcards out of a window. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/http-and-protocols.mdx` and `src/analogies/http-and-protocols/`. Embed the Simulation from `@/simulations/http-and-protocols` (T17 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
