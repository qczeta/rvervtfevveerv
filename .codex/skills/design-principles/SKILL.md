---
name: design-principles
description: Choose among Olympus screen compositions, feature structures, and ways to organize content within the existing shell.
---

1. Keep the selected shell family and compose inside its canvas. Preserve existing routes and layouts unless the user requests replacement.
2. Give each group a purpose. Use sections for related content and cards for distinct tasks or information. Prefer order, headings, alignment, and spacing over another surface.
3. Start from the closest published composition or component. Use supported props and slots to supply real data and behavior. Put feature-specific state, handlers, and routing in feature code. The project's design-system guard in `.codex/skills/design-system-guard/SKILL.md` owns component lookup and approval for gaps.
4. Make the primary action clear through placement and labels. Use disclosure for secondary information, controls for real choices, and copy for details the interface cannot convey.
5. Use realistic content, empty states, and defaults when comparing options. Prefer the composition with clearer actions, fewer decorated wrappers, and more reuse of Olympus styling.
