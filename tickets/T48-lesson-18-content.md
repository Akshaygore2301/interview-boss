---
id: T48
title: L18 Object storage - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `object-storage` following `docs/lesson-authoring.md`.

## Covers

- Where files should not live: the database, the server's disk
- File vs block vs object storage
- Buckets, keys, metadata
- Presigned URLs for direct upload and download
- Serving files through a CDN

## Analogy

Suggested: A coat check: hand over the coat, get a ticket, and anyone with the ticket gets it back. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/object-storage.mdx` and `src/analogies/object-storage/`. Embed the Simulation from `@/simulations/object-storage` (T49 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
