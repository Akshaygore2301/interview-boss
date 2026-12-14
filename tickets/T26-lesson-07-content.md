---
id: T26
title: L07 Databases - content
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Write the Lesson `databases` following `docs/lesson-authoring.md`.

## Covers

- Why not just a file: concurrent writes, queries, crashes
- SQL (tables, relations, joins) vs NoSQL (documents, key-value, wide column, graph)
- Indexes, and why they make reads fast and writes slower
- Transactions and ACID
- Postgres vs MySQL vs SQLite: when to pick each

## Analogy

Suggested: A library with a card catalog (index) vs walking every shelf to find a book. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/databases.mdx` and `src/analogies/databases/`. Embed the Simulation from `@/simulations/databases` (T27 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
