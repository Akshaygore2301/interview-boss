# Writing a Lesson

The brief for every Lesson ticket. Read it with `PLAN.md`, `GLOSSARY.md` and your ticket. Lesson 1 (`src/content/lessons/how-the-internet-works.mdx` and `src/simulations/how-the-internet-works/`) is the worked example: when this guide and Lesson 1 disagree, ask.

## Tone (ASD-STE100 plain English)

The reader is a developer preparing for an interview. Write in plain English based on ASD-STE100 (Simplified Technical English) so a curious 12-year-old or a non-native English reader can follow every sentence on the first read.

- Start from a situation the reader already knows (typing a URL, a slow website), never from a definition.
- Name a technical concept only after the reader has felt the problem it solves. When you name it, put it in **bold** and define it in one short sentence. Technical nouns (like **router**, **header**, **hash**, **cookie**, **idempotent**) are allowed once defined; keep all surrounding words plain.
- **Short sentences, one idea each:** aim for under 20 words per sentence, with a hard cap of 25 words.
- **Active voice:** name who acts ("The server checks the token", not "The token is checked"). Avoid weak openings like "There is", "There are", and "which means".
- **Simple everyday verbs, no idioms:** avoid high-register words (`utilize`, `leverage`, `facilitate`, `identifies`, `translates`, `instead`, `rather`, `however`, `despite`, `arbitrary`, `maintain`) and phrasal idioms (`falls apart`, `turns that around`, `hands back`, `a gift to attackers`). Use plain verbs (`use`, `send`, `read`, `check`, `keep`, `stop`, `change`, `fail`).
- **One word, one meaning:** do not reuse the same word with different meanings in a Lesson (for example, `pass` as both a verb and a noun).
- **No cross-lesson repetition:** do not re-teach concepts from earlier Lessons. Reference them in one short clause (for example, "Lesson 2 covered 2xx-5xx status codes").
- Use real numbers ("about 100 ms", "a few million rows") when a source backs them.
- No em dashes (use commas, parentheses or a plain hyphen). No "simply", "just", "obviously", "of course". No rhetorical flourishes, no jokes that need explaining, no "let's dive in".
- Use the terms in `GLOSSARY.md` for the site itself (Lesson, Simulation, Interview corner, Go deeper).

## Template

A Lesson is one `.mdx` file in `src/content/lessons/<slug>.mdx`. The page adds the title, Part and summary from `src/curriculum.ts`; the file starts with the first section. Sections are `##` headings with these exact names, in this order:

| Heading | What goes in it |
| --- | --- |
| `## The problem` | A concrete situation where something is missing or hard. No jargon. |
| `## The first idea` | The obvious fix a smart beginner would try, and why it breaks. |
| `## The idea` | The concept, named and explained. Use `###` subheadings when the Lesson builds several ideas on each other (each one solving the problem the last one left). |
| `## Think of it like this` | The Analogy, optionally with an analogy figure. |
| `## In code` | Only when code makes it clearer. Skip the section otherwise. |
| `## When to use it, and when not to` | Trade-offs, costs, alternatives. |
| `<InterviewCorner>` | Renders its own heading. |
| `<GoDeeper>` | Renders its own heading. |

Place the Simulation where it makes the point: right after the first idea when it shows that idea breaking, or inside the idea when it shows the concept working and lets the reader break it.

### Components

These are available in every Lesson without importing:

````mdx
<InterviewCorner>
  <Question q="What happens when you type a URL into a browser?">
    The answer, in markdown. Leave a blank line between paragraphs.

    Second paragraph.
  </Question>

  <InThirtySeconds>
    Two to four sentences that sum up the whole Lesson.
  </InThirtySeconds>
</InterviewCorner>

<GoDeeper>
  <Resource href="https://..." kind="video" source="Channel name on YouTube" length="14 min">Video title</Resource>
  <Resource href="https://..." kind="article" source="MDN" length="10 min read">Article title</Resource>
</GoDeeper>

<CodeFile name="server.ts">
```ts
// a fenced code block, highlighted at build time
```
</CodeFile>

<Wide>Anything that should break out of the reading column.</Wide>
````

The Simulation and an analogy figure are imported at the top of the file:

```mdx
import Simulation from "@/simulations/<slug>";
import { AnalogyFigure } from "@/components/analogy/AnalogyFigure";
import { Figure } from "@/analogies/<slug>/figure";

<Simulation />

<AnalogyFigure>
  <Figure />
</AnalogyFigure>
```

## Code examples

Node.js + Express in TypeScript. Show the smallest snippet that makes the point (usually under 20 lines), named with `<CodeFile>` when it is a whole file. Leave out imports and error handling unless they are the point. Never a full app.

## Simulations

A Simulation lives in `src/simulations/<slug>/index.tsx` (one default export, a client component). Build it on the shared framework in `src/components/simulation/`:

- `useSimulation(steps)` runs playback. Each step has a `caption`, the `state` the stage draws, an optional `duration` (ms at 1× for its movement) and an optional `tone` (`active`, `success`, `failure`).
- `SimulationFrame` gives the title, stage, caption, control bar (First step, Previous, Play, Step, Last step, Reset, speed, step timeline) and "Break it" row. `BreakItButton` and `OptionGroup` are the only controls.
- Optional `SimulationFrame` props: `focus` (the focal label for the current step: a heading and three cells), `inspect` (from `useStageCamera`, makes the stage zoomable), `chapter` (shown before the step count), `meter` (a running total such as "3 round trips"), `summary` (a short result under the controls) and `detailsLabel` (names the collapsed row that holds `panel` when `focus` is set).
- `GuidedStage` wraps a stage with a request and response header, a row of readings and an activity line; `StepDetails` lays out `panel` rows.
- `Stage` (960 wide, your height) and the primitives `SimNode`, `SimLink`, `SimPacket`, `SimLabel` draw the scene. Pass them `sim.move` and `sim.fade` so speed and reduced motion work.

Rules:

- **Step 0 is the ready state.** Its caption tells the learner what they are about to see and to press Play.
- **Captions** are one or two sentences, present tense, under 30 words: what is happening and why it matters. Name a term only if the Lesson has already introduced it.
- **Every "Break it" control is its own scenario.** Build the steps in `useMemo` from the Simulation's own state; a new steps array restarts from step 0. The breaking step uses `tone: "failure"` and its caption says what went wrong and what the reader should notice.
- **Movement is the explanation.** Packets and messages travel along links; nodes change tone when something happens to them. Do not move things for decoration.
- **Packets stop beside a node, never on top of its label.** Give them waypoints at the node's edge or in a lane above or below.
- **Colours come from tokens only**, through the primitives or a CSS module next to the Simulation. No hex values in `.tsx` files.
- **Motion rules** (Emil Kowalski's skills in `.claude/skills/`): travel uses `sim.move` (ease-in-out), appearing and state changes use `sim.fade` (ease-out) or a CSS `transition` on a named property (never `transition: all`, never `ease-in`). Any CSS movement you add needs a `prefers-reduced-motion` variant that keeps opacity and drops movement. Hover styles go inside `@media (hover: hover) and (pointer: fine)`.
- **Text in the stage** is 12 or 13 units (it renders at that many px on desktop). The stage scrolls sideways below 600px rather than shrinking, unless it is zoomable (`inspect`), in which case it shrinks to fit and the learner zooms in.
- **Focal label** (`focus`): one heading per step that names the change, and three cells that pair each colour on the stage with a word ("Waiting for address", "Received"). Give the active path full contrast and dim the rest with `iso-sim-live` and `iso-sim-dim`. The label must explain the step without the stage. Protocol fields and other supporting detail go in `panel`.
- Check your Simulation against the ten standards in `.claude/skills/review-animations/SKILL.md` (that skill is user-invocable only, so check by hand) and fix what you find.

## Analogy figures

Add a figure only when it explains better than the text alone; most Lessons need none. To make one:

1. Read `.claude/skills/anatomy/SKILL.md` and follow its workflow at **Figure** size (one mechanism, 40-80 parts), using its React path.
2. Put the figure in `src/analogies/<slug>/` and import the kit from `@/components/analogy/iso/` (vendored; do not edit it). Export one component, `Figure`, that renders the kit's `Plate`.
3. Wrap it in `<AnalogyFigure>`. That applies the light theme and maps every kit colour to the design tokens, so use the kit's tones (`hi`, `mid`, `lo`, `faint`, `lit`) and never set a colour yourself.
4. The readout, motion and caption must all be true to the concept. Check the figure at 1440 and 390 wide and zoom in on every junction before calling it done.

## Go deeper

- 1 video and 1-3 articles. If `PLAN.md` lists the user's YouTube playlist, look there first.
- Prefer primary sources (MDN, RFCs, official docs, the engineering blogs of companies that run the system) and well-known teachers who explain from first principles.
- Open every link and confirm it covers the Lesson's idea. Record who made it (`source`) and how long it takes (`length`, for example "14 min" or "8 min read").
- Links only. Never embed a video.

## Interview corner

- 3-5 questions a real interviewer asks about this topic, from the basic ("What is DNS?") to one that tests understanding ("What happens if the DNS server is down?").
- Each model answer is 3-4 short sentences (under 20 words each): the direct answer first, then the why, then a trade-off or an example. Write it the way a strong candidate would say it out loud.
- `<InThirtySeconds>`: two to three short sentences that sum up the whole Lesson.

## Fact checking

Every factual claim (numbers, how a protocol behaves, what a term means) must be traceable to one of the Lesson's Go deeper sources or another primary source you checked. If you cannot back a claim, leave it out.

## Length

6-8 minutes of reading: roughly 1,200-1,600 words of prose, not counting code, model answers or the Simulation. Keep `## Think of it like this` around 120-160 words and `<InterviewCorner>` around 380-480 words.

## Before you finish

- Every section above is present, in order (skip `## In code` only if code would not help).
- No em dashes anywhere (search the file for the character U+2014; there should be none).
- No sentences over 25 words; almost all sentences under 20 words. Active voice, plain ASD-STE100 vocabulary, no idioms.
- `npm run typecheck` and `npm run lint` pass.
- The Lesson reads well at 1440 and 390 wide, and the Simulation plays, steps, resets and breaks as its ticket describes.
