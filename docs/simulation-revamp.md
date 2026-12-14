# Simulation revamp for Lessons 1 and 2

The learner should be able to pause, point to the data that changed and explain the result. Keep the existing isometric artwork, type, warm surfaces, colour tokens and control bar. Keep both Simulations in their current Lesson positions.

## 1. Establish the shared behaviour

Start with a small slice of Lesson 1. Capture the current DNS answer at 1440px and 390px. Use the same step to evaluate the new layout before changing other scenes.

- Keep the machines in fixed positions. Give the active path full contrast. Subdue unrelated paths. Pair colour with a verb or status such as “Waiting for address”.
- Put essential text on a horizontal layer outside the angled artwork. Use one focal label per step. Keep labels clear of paths and machine names. Use the existing StoryPanel for supporting detail.
- At 390px the stage has 348px available. Compose a compact view with the sender, current operation and destination. Keep the same step state for both layouts. Reserve sideways scrolling for an optional full map. This changes the current narrow-screen guidance in docs/lesson-authoring.md for these two Lessons.
- Keep the focal label, caption and playback controls together on a 390 × 844 screen. Move secondary details below the controls on small screens. Reserve space to prevent layout shifts.
- In SimulationFrame and useSimulation, add Previous beside Step. It pauses and restores the prior completed state without reversing movement. Disable it at Ready. Reset retains scenario choices. Changing a scenario returns to Ready.
- Keep the existing speed, offscreen pause and reduced motion behaviour. A paused frame must explain the event without movement. Use one or two short sentences per caption, at most 25 words total. Put protocol fields in the supporting detail.
- Scope new layout rules to the two participating Lessons. Check shared playback changes against Lessons 3 to 6. Reuse existing dependencies.

**Review checkpoint.** At the DNS answer, a reader can point to the name and its matching address without consulting the caption. Check the compact view before completing Lesson 1.

## 2. Lesson 1 - How the internet works

**Question.** How does typing a name bring a page back to my laptop?

Work in src/simulations/how-the-internet-works/. Keep the existing five chapters and scenarios. Reuse the browser card, DNS data and numbered slots.

| Chapter | What to show | What the learner should notice |
| --- | --- | --- |
| Type | Show example.com in the browser beside “Address unknown”. Keep the destination visible but quiet. | The browser has a name and needs an address. |
| Look up | Carry the name to the resolver. Reveal each lookup as needed. Return the address to the browser and keep the name beside it. | The resolver returns an address. The page still has not arrived. |
| Request | Carry that same address into the destination label. Follow GET / along the selected route. | The browser now contacts the website. |
| Respond | Show the server splitting the example response into three numbered pieces. Keep their numbers readable on both paths. | Pieces can take different paths. |
| Assemble | Fill the existing arrival slots one at a time in order 2, 1, 3. Show the ordered result 1, 2, 3 before rendering the page. | Arrival order can differ from reading order. |

### Experiments

- **Again.** Start with the saved address visible. Mark lookup as skipped and say why. Compare “First visit · asked DNS” with “Repeat visit · used saved address”.
- **DNS down.** Start without a saved answer. Stop at lookup. Show “Address unknown” and “Website request never sent”. Restore DNS and replay the same visit.
- **Cut a cable.** Mark the broken link and highlight the alternate route at the decision point. Preserve arrival order 1, 2, 3 in this example. End with the same page.

**Review checkpoint.** Ask a first-time reader why the page loads with a cut cable but fails when DNS is unavailable on a first visit. Record what they could infer from the stage alone. Revise any ambiguous step before reusing the layout.

## 3. Lesson 2 - HTTP and protocols

**Question.** What can someone on the network read, and what makes a page wait?

Work in src/simulations/http-and-protocols/. Keep all seven existing scenarios. Open on the normal HTTPS visit. Use the same browser, Wi-Fi and server positions across scenarios. Show only the supporting information needed for the current chapter.

### Normal visit

1. **Connect.** Highlight the two endpoints. Increment the round-trip meter only when the reply returns. For HTTP/3, show connection setup and security together.
2. **Secure.** Separate agreement on keys from the first encrypted request. Show the browser and server reading the same request. Show encrypted bytes at the observer. Keep cipher names and handshake fields available in details.
3. **Request.** Show GET / followed by index.html. Reveal the three dependent files only after the HTML arrives.
4. **Fetch files.** Give app.css, app.js and logo.png stable rows. Show waiting, in transit and received. Demonstrate sequential requests on the example HTTP/1.1 connection and overlapping streams on HTTP/2 and HTTP/3.
5. **Compare.** Retain the completed run when switching versions. Compare setup trips and file delivery separately. Derive totals from scenario state. Label the existing 6, 4 and 3 round trips as results of this one-connection example, with 56 ms per trip. Avoid universal speed claims.

### Experiments

- **Without TLS.** Compare the same fictional login message with and without encryption. Keep the observer in the same place. Identify which fields the observer can read. Avoid implying TLS hides all network metadata.
- **Drop a packet.** Keep the missing piece and file positions consistent. Pause the explanation at the arrival of piece 3. Separate “Received” from “Available to the page”. TCP holds later bytes. QUIC can deliver an independent stream. Plain UDP provides no automatic recovery. Preserve QUIC's new packet number when retransmitting the missing data.

**Review checkpoint.** Ask the reader which file can appear while another is missing, what the observer can read and why HTTP/3 saves a setup trip in this example.

## 4. Verification and handoff

- At 1440 × 900 and 390 × 844, walk every scenario with Step and Previous. Check Ready, the key decision and the final result. Capture those frames for review.
- Play at 1× and 2×. Check label collisions, moving packets, pause, resume, reset, replay and scenario changes. Repeat key steps with reduced motion, touch and keyboard.
- Hide captions during review. Ask a new reader to explain the DNS result, packet order, encrypted request and blocked file. Record actual answers separately from the technical checks.
- Run npm run typecheck, npm run lint and npm run build. Check Lesson 3 to 6 playback and layout for regressions.
- Update docs/lesson-authoring.md with the approved mobile and focus rules. Keep later Lesson redesigns outside this scope.
