---
id: T15
title: User review of the vertical slice
type: dependent
depends_on: [T06, T07, T13, T14]
status: done
review: human
---

The user reviews Lesson 1 and everything around it before the other 17 Lessons are built on the same template.

## Scope

- Run `npm run build` and start the site.
- Ask the user to review: home page, shell and navigation, Lesson 1 content, Simulation, analogy figure, Interview corner, Go deeper, mobile layout.
- Turn each piece of feedback into a new ticket (next free id, `depends_on` set correctly). Feedback that changes the template or the authoring guide must be done before Lessons 2-18 start, so add those tickets to the `depends_on` of T16-T49.

## Done when

- The user approves the slice; only the user sets this ticket to `done`.
