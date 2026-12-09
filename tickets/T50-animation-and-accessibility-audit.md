---
id: T50
title: Animation and accessibility audit
type: dependent
depends_on: [T14, T17, T19, T21, T23, T25, T27, T29, T31, T33, T35, T37, T39, T41, T43, T45, T47, T49]
status: todo
---

Check every Simulation as one set, so they feel like one course.

## Scope

- Run the `review-animations` and `animation-performance` skills across `src/simulations/` and `src/components/simulation/`.
- Check each Simulation with keyboard only, with reduced motion on, on a phone-sized screen, and with a screen reader reading the captions.
- Fix issues in place; if a fix belongs to the shared framework, fix it there once.

## Done when

- No open findings from either skill.
- Every Simulation passes the four checks above.
- `npm run build` passes.

## Known findings

Reported by Lesson tickets, out of their scope:

- `SimLabel` text appears with a plain fade (no small rise like other appearing elements). (T19)
- Pause does not freeze a packet already in flight; it finishes its move. (T19)
