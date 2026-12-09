# Interview Boss

- **Specs & vocabulary:** Follow `PLAN.md`, `GLOSSARY.md` (use Lesson, Part, Simulation, Analogy, Interview corner, Go deeper), and `docs/lesson-authoring.md`.
- **Tickets:** Work comes from `tickets/`. Follow `tickets/README.md`: run `tickets/ready.sh`, pick ready tickets, and run independent tickets in parallel with sub-agents.
- **Lesson copy (ASD-STE100 plain English):**
  - Short sentences, one idea each: aim for <=20 words, hard cap 25 words.
  - Active voice; simple everyday verbs; no idioms or phrasal verbs; one word = one meaning.
  - Bold and define technical terms in one sentence only after showing the problem they solve.
  - No em dashes (`—`), no filler ("simply", "just", "obviously", "of course"), and no re-teaching prior Lessons (link/reference in one short clause).
  - Target length: ~1,200–1,600 prose words (6–8 min), `## Think of it like this` ~120–160 words, `<InterviewCorner>` ~380–480 words (3–4 short spoken sentences per answer).
- **Verify before done:** Run `npm run typecheck`, `npm run lint`, and `npm run build`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
