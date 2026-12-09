---
id: T17
title: L02 HTTP and network protocols - simulation
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Build the Simulation for `http-and-protocols` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A browser and a server exchange a TCP handshake, a TLS handshake, then an HTTP request and response. A toggle switches HTTP/1.1 (one request at a time) to HTTP/2 (many requests on one connection).

## Break it

- **Drop a packet**: TCP notices and resends it; switch to UDP and it is simply lost.
- **Skip TLS**: an eavesdropper on the path reads the password in plain text.

## Scope

Only edit `src/simulations/http-and-protocols/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
