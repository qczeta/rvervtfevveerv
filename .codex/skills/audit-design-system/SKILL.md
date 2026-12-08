---
name: audit-design-system
description: Audit Olympus UI changes for design-system drift before handoff or on request. Check changed files and reuse validation already completed for the same changes.
---

# Audit Olympus UI

1. Use current `.proto/preflight.json` or task evidence for the installed revision and materialization. If that evidence is missing or stale, run `bash .codex/skills/scripts/verify-design-system.sh .`. Report missing or stale runtime files and the Olympus Design Studio refresh path.
2. Reuse a passing `npm run design-system:check` on the current changes. Otherwise run it, or use `node .codex/skills/scripts/audit-hand-built-ui.js .` if the npm script is absent. The build already runs the audit in scaffolded projects.
3. Review the affected diff, including new files. Check for changes to synced files, duplication of shell-owned chrome, and violations of `shell-constraints.json` such as a FAB outside Canvas or a drawer or Athena panel in application chrome. Check the token stylesheet wiring if the root styles changed.
4. For any suspected recreated control, reuse the task's catalog and export evidence. Search only unresolved controls by purpose. Flag an available Olympus match that was bypassed or a substitute outside the project-selected add-ons and user approvals. Verify changes against the design-system guard in `.codex/skills/design-system-guard/SKILL.md`, including approved assets and tokens.

Report blockers and warnings with file locations. The audit blocks hand-built controls, fake design-system markers, ad hoc chrome styles, and unapproved imagery. It also flags redundant copy and single-option navigation. Fix in-scope blockers before handoff. When this is part of delivering a UI change, use the guard's shared static and live preview checks and reuse results from the same revision.
