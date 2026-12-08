---
name: olympus-grid-system
description: Size and align page-level Olympus regions using exported grid columns, gutters, and responsive spans.
---

The exported Olympus grid has up to 12 equal columns, 16px outer margins, and 16px gutters. Content spans 3–12 columns. Use 12, 6, 4, or 3 where they fit, and center or offset narrower regions as needed. The guides show 1440px (lg), 375px (sm), and an 8px guide. Other breakpoint values are unspecified. In Figma, Control-G shows the AppShell template's grid overlay.

- Align page headers, panels, full-width sections, and supporting rails to shared columns within the existing canvas. Prefer a matching Olympus layout or published composition. Use CSS grid for product content when the catalog has no matching layout.
- Use existing project primitives or tokens for grid spacing and component tokens within each region. Keep shell chrome, navigation, dialogs, and component internals outside the page grid unless an explicit change is permitted by `shell-constraints.json`.
- Follow the reference or established project reflow at narrow widths. Retain task hierarchy and access to supporting content. Ask for the intended behavior if neither source covers a requested breakpoint.

Check alignment and overflow at the requested widths, including the narrowest. For code changes, use the project's design-system guard in `.codex/skills/design-system-guard/SKILL.md` for verification.
