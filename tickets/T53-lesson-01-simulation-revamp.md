---
id: T53
title: L01 How the internet works - guided simulation
type: dependent
depends_on: [T52]
status: in_review
review: human
---

Rework the Lesson 1 Simulation on the T52 framework so the learner can pause, point to the data that changed and explain the result. Keep the isometric artwork, the five chapters and both experiments.

**Question.** How does typing a name bring a page back to my laptop?

## Scope

Only edit `src/simulations/how-the-internet-works/`.

## Shared rules

- Keep the machines in fixed positions. Give the active path full contrast and dim unrelated parts.
- Pass `focus` with one focal label per step: usually who sends, what happens and who receives. Keep protocol fields in `panel`.
- Captions are one or two short sentences, at most 25 words in total. A paused step must make sense without movement.

## Chapters

| Chapter | What to show | What the learner should notice |
| --- | --- | --- |
| Type | example.com in the browser beside "Address unknown". The destination stays visible but quiet. | The browser has a name and needs an address. |
| Look up | Carry the name to the resolver. Reveal each lookup as needed. Return the address to the browser and keep the name beside it. | The resolver returns an address. The page still has not arrived. |
| Request | Carry that same address into the destination label. Follow GET / along the selected route. | The browser now contacts the website. |
| Respond | The server splits the response into three numbered packets. Keep their numbers readable on both paths. | Packets can take different paths. |
| Assemble | Fill the arrival slots one at a time in order 2, 1, 3. Show the ordered result 1, 2, 3 before the page renders. | Arrival order can differ from reading order. |

Call the numbered parts "packets" in every caption and label.

## Experiments

- **Again.** Start with the saved address visible. Mark lookup as skipped and say why. Compare "First visit · asked DNS" with "Repeat visit · used saved address".
- **DNS down.** Start without a saved answer. Stop at lookup. Show "Address unknown" and "Website request never sent". The last caption tells the learner to switch DNS down off and press Play to replay the same visit. No extra button: `BreakItButton` and `OptionGroup` are the only controls.
- **Cut a cable.** Mark the broken link and highlight the other route at the decision point. Keep arrival order 1, 2, 3. End with the same page.

## Done when

- Every scenario works with Play, Previous, Step and Reset.
- Every "Break it" caption explains what went wrong.
- Checked against `.claude/skills/review-animations/SKILL.md` by hand; findings fixed.
- Type check and lint pass.
