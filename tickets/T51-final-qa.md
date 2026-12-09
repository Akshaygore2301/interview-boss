---
id: T51
title: Final QA
type: dependent
depends_on: [T13, T16, T18, T20, T22, T24, T26, T28, T30, T32, T34, T36, T38, T40, T42, T44, T46, T48, T50]
status: todo
review: human
---

Last pass before the user decides on deployment.

## Scope

- `npm run build`, lint and type check pass.
- Every Go deeper link opens and still points at the intended page.
- Every Lesson follows the template and reads in 8-12 minutes.
- Terms match `GLOSSARY.md` across all Lessons.
- No color, size or icon outside the design system.
- Ask the user to decide on deployment and record it in `PLAN.md`.

## Done when

- All checks pass and the user approves.
