---
id: T32
title: L10 Caching - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `caching` following `docs/lesson-authoring.md`.

## Covers

- Why caching: some work is slow and repeated
- Cache hit, miss, hit rate
- Where caches live: browser, CDN, application (Redis), database
- Cache-aside, write-through, write-back
- TTL, eviction (LRU), invalidation
- Code: cache-aside with Redis in Express

## Analogy

Suggested: Keeping snacks in your desk drawer instead of walking to the shop every time. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/caching.mdx` and `src/analogies/caching/`. Embed the Simulation from `@/simulations/caching` (T33 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
