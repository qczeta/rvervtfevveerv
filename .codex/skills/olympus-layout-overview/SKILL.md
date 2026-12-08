---
name: olympus-layout-overview
description: Choose Olympus page regions such as Shell Content, Workspace Content, or an App Window, and preserve their order on narrow screens.
---

Use the exported AppShell layout patterns within the canvas allowed by `shell-constraints.json` and `src/components/ShellLayout.tsx`.

- The default is Sidebar → OS Shell. Inside the OS Shell, Header comes before Shell Content, Workspace Content, or App Window.
- The docked variation is Sidebar → docked Athena Window → OS Shell. Use it only when the selected shell already supports docking.
- AthenaOS starts its layout grid in Main. Shell Content can divide into columns. Workspace Content is an open pixel-grid canvas for positioned content. An App Window places app tabs before app navigation and then app content.
- App layouts inherit their parent's light or dark mode.

Choose regions around the primary task and action. Use Olympus compositions for those regions. Read the grid skill in `.codex/skills/olympus-grid-system/SKILL.md` when column spans or gutters need a decision. Keep the reading order on narrow viewports and retain access to secondary regions. For a pattern the overview does not cover, use the closest established project layout or ask for direction if none fits. Follow the project's design-system guard in `.codex/skills/design-system-guard/SKILL.md` for implementation and verification.
