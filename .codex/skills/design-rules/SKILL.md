---
name: design-rules
description: Check shell, surface, asset, and information rules before editing an Olympus page or feature UI.
---

Before editing a page or feature UI, follow the project's design-system guard in `.codex/skills/design-system-guard/SKILL.md`. It owns preflight, bounded catalog lookup, approvals, named imports, and verification. If the local guard is missing, report that the project skill pack is incomplete and stop the UI edit.

- **Shell.** Keep the current route and shell files unless the user explicitly requests replacement and `shell-constraints.json` permits it. Stay within the selected ZMP or AthenaOS family.
- **Surfaces.** Let Olympus components own their backgrounds, borders, radii, shadows, and density. Flatten decorative nested surfaces. Use exported tokens when a wrapper genuinely needs chrome or spacing.
- **Assets.** Use existing product art from `public/illustrations/` and backgrounds from `public/backgrounds/`. Add, generate, or download new artwork only when explicitly requested.
- **Information.** Show each fact once, with assistive text where needed. Use grouping, labels, and actions to make the flow clear. Show content directly when navigation would expose only one option.

Use the guard's handoff checks, including `npm run design-system:check` for UI changes. Verify the affected screen and fix introduced violations before handoff.
