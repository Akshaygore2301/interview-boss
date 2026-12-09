# Tickets

Each `T*.md` file is one ticket. Its frontmatter is the source of truth for its state:

```yaml
id: T06
title: App shell
type: dependent          # independent (no dependencies) or dependent
depends_on: [T03, T04, T05]
status: todo             # todo | in_progress | in_review | done | blocked
review: human            # only on tickets the user must approve
```

## How agents work these tickets

1. Run `tickets/ready.sh`. It lists every ticket whose status is `todo` and whose dependencies are all `done`.
2. Pick up ready tickets on your own; do not wait to be told which one.
3. If more than one ticket is ready, do not work them one by one: set each to `in_progress`, then launch one sub-agent per ticket in parallel (up to 5 at a time), giving each its ticket file, `PLAN.md` and `GLOSSARY.md` as the brief.
4. A sub-agent edits only the files its ticket's Scope names, and checks its work with the type check and lint only. The agent that launched them runs `npm run build` once the batch finishes, since parallel builds clash.
5. When a ticket's "Done when" list is met, set it to `done`, or to `in_review` if it has `review: human`. Only the user moves `in_review` to `done`. Done tickets can be deleted: `ready.sh` treats a missing dependency as done.
6. If a ticket cannot proceed, set it to `blocked` and add a `## Blocked` section saying why.
7. Run `tickets/ready.sh` again and repeat. When nothing is ready, stop and tell the user what is waiting on them (`in_review` or `blocked` tickets).

Do not commit unless the user asks.

## Order

- T01, T02 are independent and start immediately.
- T03-T12 build the shared foundations.
- T13, T14 build Lesson 1; T15 is the user's review of the whole vertical slice.
- T16-T49 are Lessons 2-18 (a content ticket and a Simulation ticket each), all unblocked by T15 and independent of each other.
- T50 audits every Simulation; T51 is final QA.
