---
id: T54
title: L02 HTTP and protocols - guided simulation
type: dependent
depends_on: [T52]
status: in_review
review: human
---

Rework the Lesson 2 Simulation on the T52 framework. Keep the isometric artwork and all seven scenarios. Open on the normal HTTPS visit, with the browser, Wi-Fi and server in the same places in every scenario.

**Question.** What can someone on the network read, and what makes a page wait?

## Scope

Only edit `src/simulations/http-and-protocols/`.

## Shared rules

- Give the active path full contrast and dim unrelated parts.
- Pass `focus` with one focal label per step. Keep cipher names and handshake fields in `panel`.
- Captions are one or two short sentences, at most 25 words in total. A paused step must make sense without movement.

## Normal visit

1. **Connect.** Highlight the two endpoints. The round-trip meter goes up only on the step where the reply arrives. For HTTP/3, show connection setup and security together.
2. **Secure.** Separate agreeing on keys from the first encrypted request. Show the browser and server reading the same request and encrypted bytes at the observer.
3. **Request.** Show GET / and then index.html. Reveal the three files only after the HTML arrives.
4. **Fetch files.** Give app.css, app.js and logo.png stable rows with waiting, in transit and received. Sequential requests on HTTP/1.1; overlapping streams on HTTP/2 and HTTP/3.
5. **Compare.** Keep the completed run when switching versions. Compare setup trips and file trips separately. Work out every total from one record per HTTP version. Label 6, 4 and 3 round trips as results of this one-connection example, at 56 ms per trip. No universal speed claims.

## Experiments

- **Without TLS.** Compare the same fictional login with and without encryption, with the observer in the same place. Name what the observer can read in both cases: with TLS it still sees the IP addresses, the site name, the timing and the sizes, but not the request or the password.
- **Drop a packet.** Keep the missing packet and file positions the same. Pause the explanation when packet 3 arrives. Separate "Received" from "Available to the page". TCP holds later bytes; QUIC can deliver an independent stream; plain UDP has no automatic recovery. QUIC resends the missing data in a new packet number.

## Done when

- Every scenario works with Play, Previous, Step and Reset.
- Every "Break it" caption explains what went wrong.
- Checked against `.claude/skills/review-animations/SKILL.md` by hand; findings fixed.
- Type check and lint pass.
