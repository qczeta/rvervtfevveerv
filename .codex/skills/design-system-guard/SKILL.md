---
name: design-system-guard
description: Apply Olympus component, token, shell, and fallback rules before editing prototype UI. Includes the checks for handing off a UI change.
---

## Preflight

Before UI work, read `.proto/preflight.json` once per task. Recheck if the file or recorded design-system commit changes. Continue with `designSystem.ok: true`. If `designSystem.needsRefresh` is true, stop the UI edit and direct the user to **Olympus Design Studio → Refresh design system**. Olympus Design Studio owns refresh and codegen.

If preflight is missing, ask the user to open the project in Olympus Design Studio. For an explicit fallback check, run `bash .codex/skills/scripts/verify-design-system.sh "$(pwd)"`. Exit 1 or 2 calls for the same refresh. A local pass only verifies remote freshness when the configured remote was reachable.

Use the relevant rules from `AGENTS.md` and `shell-constraints.json`. Use the preflight commit and `src/design-system/meta.json` profile/source to identify the materialized runtime. Read supporting files only if they resolve the current decision.

## Resolve each UI component

Search before editing page or feature UI. Look up each distinct requested control or block by its specific name and try relevant synonyms if needed. Reuse a verified match in the task while the design-system commit, API, and requested variant are unchanged.

```bash
node .codex/skills/scripts/catalog-search.js "ComponentName" --project "$(pwd)" --limit 5
```

- If `design-manifest.json` declares `@zetaglobal/olympus/compositions`, check `compositionExportContract` for the requested block and use its declared import and named export when an entry fits. Otherwise prefer Zeta, Olympus patterns, `shadcncraft`, and generic `shadcn` in that order. Inspect plausible Zeta matches before using a generic exact-name hit. The limit preserves exact hits. Narrow the query or expand the limit when needed.
- `NO MATCH` with exit 2 is a completed search. Fix a catalog or command error before proceeding. An unsuccessful lookup leaves the component choice unresolved.
- Verify the named export and public props or slots in the exporting module. Use the direct import path and record it before editing. For a supplied Storybook URL, inspect the exact story and variant. If unavailable, inspect local source and story metadata and report the unavailable story check.
- Use supplied Figma references for the requested page composition. Resolve design-system component APIs, tokens, icons, and shell boundaries from the local Olympus runtime.

**Cards.** Use `Card` from `@/components/zeta/cards/card` for a generic surface, including an empty card. `<Card />` is valid when the surface is intentionally empty. Use `CardBody` for content and let `Card` provide the surface and default padding. For file upload or drop zones, use `CardLibraryUpload` from `@/components/zeta/cards/card-library-upload`. Wire browse via `buttonProps`, drag state and handlers via its public props, and file validation and upload in the feature.

### When the catalog has a gap

After a completed search and relevant alternate terms find no suitable component or composition, check `libraries.json`. An `external` entry with an `npm` package and matching `preset` or `custom: true` records approval within that library's documented purpose. Docs-only entries, incidental dependencies, and packages approved for another purpose do not grant approval. For any other substitute, seek approval for the specific implementation before coding unless the user already authorized it. Report the gap and fallback scope.

Keep Olympus around the missing feature. A page assembled from existing components and approved fallbacks needs no separate approval. Wiring public props, slots, data, and handlers to Olympus components requires no approval.

## Preserve the project design system

- Keep materialized components (`zeta`, `olympus`, `shadcncraft`, `shadcn`), icons, and `src/design-system/` read-only. Use the published exports for controls and chrome. Keep behavior and approved extensions under `src/components/features/`. Use `.codex/skills/_reference/extend-shells.md` when a published block has fixed content. Avoid stand-ins, duplicate `src/components/ui/` modules, Style Dictionary, root `tokens/`, and parallel sync or codegen.
- Keep the scaffolded AppShell in charge of chrome and render the page in its canvas. Never place an AppShell inside another AppShell or in a route/feature already rendered by the scaffolded AppShell. An Olympus OS-Shell layout may be used inside that AppShell through its supported API. Keep AppShell usable as a standalone root. Reserve the FAB for Canvas and keep drawer and Athena controls out of Application chrome according to `shell-constraints.json`.
- Let components own their chrome. Use exported tokens for wrapper radius, shadow, padding, gaps, margins, or dimensions when a wrapper needs them. Use project CSS variables and token utilities in place of inline styles, hardcoded values, or ad hoc chrome utilities. Content-specific sizes may follow documented product needs.
- Use `@/icons` when an icon exists. Otherwise use the icon package allowed in the project. For product, illustration, empty-state, hero, or campaign art, list `public/illustrations/` and choose an existing asset. For background art, check `public/backgrounds/`. Cite the chosen asset. Generating, downloading, or adding a new asset requires an explicit request.
- Keep status labels within the owning data model's allowed values. Convey state, progress, counts, and selection once. Use helper text for information the UI does not convey. Show content directly when navigation, filters, or a step control would have only one option.

## Verify an edit

1. For focused edits, run `npm run type-check` when TypeScript changed and `npm run design-system:check` for UI changes. Use `npm run build` for dependency or build-config changes, shell or route architecture, broad changes, production-only behavior, or a PR or release gate. Keep Next.js production and live development output separate. Reuse checks the build already runs.
2. Use `ods_verify_preview` when offered. Otherwise use a headless browser on the existing preview. Check the affected route after hydration for a blank screen, server errors, and React/Next.js errors. Exercise each changed control. Use a visible browser only if requested or required for authentication.
3. If synthetic input may have missed, inspect the target and retry once with another method. Keep waits on unchanged states to about 10 seconds per attempt. Change code only when there is independent evidence of a defect and recheck confirmed fixes.
4. If preview access is unavailable or a check stays inconclusive, finish feasible changes and static checks. Report implementation blockers separately from unverified browser checks. Include component matches and material gaps in the handoff.
