---
name: prototype-app
description: Route work in an Olympus Design Studio prototype to its project-local skills. Applies to workspaces with .proto/preflight.json.
---

Use the skill pack in `.codex/skills/` for the workspace's Olympus version. If the workspace has no `.proto/preflight.json`, leave Olympus conventions out of unrelated projects.

- For a picked element or `.proto/selection.json`, use `.codex/skills/preview-pick/SKILL.md`. Its text-only path is scoped to the resolved editable source. UI changes still require the design-system guard.
- For other work, read `.proto/preflight.json` once per task. Recheck if the file or recorded design-system commit changes. Use `/prototype-setup` for setup or version questions.
- Before UI work, follow `.codex/skills/design-system-guard/SKILL.md` for component lookup, allowed fallbacks, and verification. If the guard is missing, stop the UI edit and report the incomplete project skill pack.
- Use `/olympus-grid-system` for columns, gutters, or responsive grid alignment. Use `/olympus-layout-overview` for page regions, hierarchy, or their responsive order. Follow `/prototype-screen-to-page` for full-screen implementation.
- For visual direction, use `/design-philosophy`. For structural choices, use `/design-principles`. Use `/design-rules` for page-edit constraints and `/what-would-cedric-do` for critique.
