# Interview Boss plan

Interview Boss teaches backend engineering and system design from first principles, so a developer preparing for interviews understands why each piece exists, not just what it is called. Vocabulary lives in `GLOSSARY.md`. The work is split into tickets in `tickets/`.

## Decisions

- **Audience**: developers (junior to mid, or switching careers) preparing for backend and system design interviews. Write in plain English inspired by ASD-STE100: simple everyday words, active voice, short sentences (under 20 words, hard cap 25), no idioms, and no term used before the problem that needs it. Depth stops at what an interview expects.
- **Stack**: React with Vite and React Router (framework mode), TypeScript. Fully static: every page is prerendered to HTML at build time. Lessons are MDX, each its own route; Simulations are React components (SVG + Motion). No backend, accounts, quizzes or saved progress.
- **Code examples**: Node.js + Express in TypeScript. Short snippets, syntax highlighted, not runnable.
- **Length**: 6-8 minutes of reading per Lesson (~1,200-1,600 words of prose), not counting code, model answers or time in the Simulation.
- **Accuracy**: every factual claim is checked against the Lesson's Go deeper sources. The user reviews every Lesson before it counts as done.
- **Out of scope**: OpenAPI contracts, dark mode, search, deployment (decided after Lesson 1 is approved).

## Curriculum

| # | Part | Lesson | Slug |
|---|------|--------|------|
| 1 | Foundations | How the internet works | `how-the-internet-works` |
| 2 | Foundations | HTTP and network protocols | `http-and-protocols` |
| 3 | Building an API | REST API design | `rest-api-design` |
| 4 | Building an API | Routing and controllers | `routing-and-controllers` |
| 5 | Building an API | Middleware | `middleware` |
| 6 | Building an API | Authentication and authorization | `authentication-and-authorization` |
| 7 | Data | Databases (SQL vs NoSQL, Postgres vs MySQL vs SQLite) | `databases` |
| 8 | Data | Replication (leader-follower, multi-leader) | `replication` |
| 9 | Data | Clustering and sharding | `clustering-and-sharding` |
| 10 | Data | Caching | `caching` |
| 11 | Work outside the request | Task queues and background jobs | `task-queues-and-background-jobs` |
| 12 | Work outside the request | Webhooks | `webhooks` |
| 13 | Real-time | Polling vs SSE vs WebSockets | `real-time-communication` |
| 14 | Running in production | Logging and monitoring | `logging-and-monitoring` |
| 15 | Running in production | Backend security | `backend-security` |
| 16 | Running in production | Scaling | `scaling` |
| 17 | Running in production | Concurrency vs parallelism | `concurrency-and-parallelism` |
| 18 | Running in production | Object storage | `object-storage` |

## Lesson template

Every Lesson follows the same first-principles arc:

1. **The problem**: a concrete situation, no jargon.
2. **The naive fix**: and the Simulation showing it break.
3. **The concept**: named only now, as the answer to the problem.
4. **Analogy**: a real-world comparison, optionally with an analogy figure.
5. **Code example**: where it applies.
6. **Trade-offs**: when to use it and when not to.
7. **Interview corner**: 3-5 likely questions with collapsible model answers, plus a 30-second summary.
8. **Go deeper**: 1 best video and 1-3 best articles, links only, no embeds. The user's YouTube playlist is preferred, then the public web.

## Simulations

- Interactive, never autoplay. The learner triggers events ("Send request", "Add a cache") and watches the effect.
- One shared control bar: First step, Previous, Play/Pause, Step, Last step, Reset, speed (0.25× to 2×) and a step timeline that jumps to any step. Previous and every jump land on the end of a step; movement never plays in reverse. Reset keeps the scenario choices; changing a scenario returns to Ready.
- A plain-language caption for each step ("Your laptop asks the DNS server: where is google.com?").
- A Simulation can add a focal label: one heading and three cells per step (usually who sends, what happens, who receives), so a paused step explains itself without movement. Supporting detail then sits in a collapsed row under the controls.
- A Simulation can let the learner zoom the stage: double-click or double-tap to zoom in, drag or use the arrow keys to pan, and the zoom buttons to step in, out or back to the automatic view. A zoomable stage shrinks to fit narrow screens; any other stage scrolls sideways below 600px.
- At least one "break it" control per Simulation (drop a packet, kill a server).
- Pauses when scrolled off screen; goes still under reduced motion; works with touch.
- Motion follows Emil Kowalski's skills (`emilkowalski/skills`): ease-out, animate only transform and opacity, UI transitions under 300ms, no `transition: all`. Every Simulation is reviewed with the `review-animations` skill.

## Analogy figures

Made with the anatomy skill (`wheresryan22/anatomy`), only in the Analogy section, only where a figure explains better than text. Light theme, colors remapped to the design system through its `--anatomy-*` tokens. Never used for Simulations.

## Design system

- **Fonts**: Inter for prose and UI, Geist Mono for code and metadata, self-hosted with Fontsource, with fallback fonts sized to match in `src/app/globals.css`. Weights 400, 500 and 600. Licenses live in `public/font-licenses/`.
- **Sizes**: 12–24px for UI and headings, 16px for Lesson prose, and a fluid 28–44px display size for page titles.
- **Colors**: warm off-white, dark text, subtle borders, and a muted green accent. Simulation colors mark success, failure, and activity. Shared values live in `src/styles/tokens.css`. Light theme only.
- **Icons**: Lucide at stroke width 1, behind one `Icon` component so swapping to Nucleo later touches one file.

## Layout

- A Curriculum button in the header opens a drawer that lists Parts and their Lessons.
- Each Lesson with sections has an outline, built at compile time. It sits sticky beside the text on wide screens and becomes a sticky, collapsible bar on smaller screens. It shows the current section, reading progress, and estimated reading time.
- Lesson text sits in a reading column of about 680px; Simulations break out to about 960px.
- Each Lesson ends with previous/next links.
- The home page is a curriculum map: every Part, its Lessons, and one line on each.
- Desktop first, responsive down to phones.

## Project layout

Fixed up front so tickets running in parallel never edit the same file.

- `src/root.tsx`, `src/routes.ts`: the HTML document and the route table
- `src/app/`: route modules: the home page, the Lesson layout and Not found
- `src/curriculum.ts`: the Parts and Lessons registry (all 18 Lessons registered once, in T05)
- `src/content/lessons/<slug>.mdx`: one file per Lesson, each its own route
- `src/simulations/<slug>/`: one folder per Simulation (stubs created in T10)
- `src/analogies/<slug>/`: optional analogy figure
- `src/remark-lesson-outline.mjs`: builds each Lesson's outline and section heading ids at compile time
- `src/components/`: shared UI (shell, Lesson template, Simulation framework, `Icon`)
- `src/styles/`: design tokens
- `docs/lesson-authoring.md`: the brief every Lesson ticket follows

## Delivery

1. Shared foundations and Lesson 1 end to end (T01-T14).
2. The user reviews the vertical slice (T15). Feedback becomes new tickets.
3. Lessons 2-18 in parallel, each as a content ticket and a Simulation ticket (T16-T49), each reviewed by the user.
4. Animation and accessibility audit (T50), then final QA (T51).

## Open items

- **YouTube playlist URL**: not provided yet. Go deeper uses the public web until it is.
- **Nucleo license**: assumed none, so Lucide stands in.
