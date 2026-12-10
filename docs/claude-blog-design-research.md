# Claude Code article design research

The visual assessment uses the supplied desktop screenshot. The published article confirms the section links, reading-time label, and code-block controls. Mobile layout and interaction behavior remain unverified. [A practical guide to shipping with Claude Code](https://claude.dev/blog/the-work-after-you-open-a-pr/)

## Visual direction

The page combines an editorial reading layout with terminal-inspired details. A warm off-white background, dark text, generous empty space, and restrained rules make the article feel calm. A coral pixel illustration, monospaced uppercase labels, bracketed navigation hints, and tree characters give it a developer-tool identity.

## Composition and typography

- The top navigation spreads across the viewport, with a pixel mascot on the left and a high-contrast action on the right.
- The article header begins well below the navigation. Its title, description, and illustration align with the reading column, while author, category, and date sit in a wider metadata row.
- A fine horizontal rule separates the header from the article. Below it, a narrow table of contents occupies the far-left rail while the prose starts on the same vertical axis as the header.
- A large sans-serif title establishes the strongest hierarchy. Comfortable sans-serif body text supports reading. Small monospaced labels mark navigation and metadata as interface elements.
- The page relies on spacing, alignment, and type scale to group content. The sparse framing gives the reading column visual priority.
- The table of contents uses tree characters, a percentage display, and a reading-time label. The article includes section links, tables, and code blocks with copy controls. [Article](https://claude.dev/blog/the-work-after-you-open-a-pr/)

## Assessment

The strongest quality is its consistent visual language. Terminal cues appear in several small places, while the article remains readable. The large header and wide gutters lend the article an editorial feel. The outline and reading-time cue make a long article easier to approach.

The desktop screenshot also shows tradeoffs. Large areas of whitespace delay the start of the article. Small, muted monospaced labels may be harder to read. The wide gap between the outline and text uses significant horizontal space. Mobile layout, contrast ratios, keyboard access, sticky behavior, and progress updates need separate verification.

## Ideas for Interview Boss

- Preserve the readable central Lesson column and give the Lesson title and introduction a clear, spacious start.
- Give readers direct access to sections within a Lesson, especially Interview corner. The Curriculum drawer already handles navigation between Lessons. [Curriculum list](../src/components/shell/CurriculumList.tsx)
- Give labels, metadata, and code a consistent secondary typographic treatment while keeping prose comfortable to read.
- Use whitespace and subtle dividers to separate major Lesson sections, reserving stronger visual emphasis for Simulations and important actions.
- Build a distinct Interview Boss identity around its teaching purpose. The reference's coral mascot and terminal ornament are tied to Claude Code's own brand.

The project plan already specifies a roughly 680px reading column, a wider Simulation area, curriculum navigation, and a restrained light theme. The shared Lesson layout is the natural place to refine typography and spacing. [Interview Boss plan](../PLAN.md) · [Lesson layout styles](../src/components/shell/lesson-frame.module.css)
