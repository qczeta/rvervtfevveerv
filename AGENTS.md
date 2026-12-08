# Project: rvervtfevveerv

A new prototype

## Design Source
- Figma prototype file: 
- Design system: **Olympus** — zeta, shadcn, shadcncraft (git-synced, read-only)

## Stack
- Framework: Next.js 15 (App Router)
- Language: TypeScript — strict mode — no `any`
- Styling: Tailwind CSS 4 — classes map to design-system tokens via tailwind.config.ts
- Design system: **Olympus** (Zeta components and published compositions first; generic shadcn primitives are fallback, with Lucide icons and Olympus tokens)
- App Shell: **Zeta ZMP**
- External libraries: Recharts, D3, React Flow
- State: zustand
- Data fetching: server-components

## External libraries
- **Recharts** — npm: `recharts` — docs: https://recharts.github.io
- **D3** — npm: `d3` — docs: https://d3js.org
- **React Flow** — npm: `@xyflow/react` — docs: https://reactflow.dev

See `libraries.json` for the selected project add-ons and documentation.

## File Structure
```
src/
  app/                  → Next.js routes
  components/
    zeta/               → READ-ONLY Olympus assemblies (AppShell, Card, Layout…)
    shadcn/             → READ-ONLY shadcn primitives (Button, Dialog…)
    shadcncraft/        → READ-ONLY shadcncraft pro blocks
    ShellLayout.tsx     → App shell wrapper (editable)
    features/           → Prototype-specific screens
  icons/                → READ-ONLY Olympus icons
  design-system/tokens/ → READ-ONLY Olympus tokens
  lib/                  → Utilities, hooks, API clients
  styles/
    globals.css
```

## Component rules
- **Lookup order:** matching composition contract → `@/components/zeta` → Olympus patterns → `@/components/shadcncraft` → generic `@/components/shadcn` primitives
- For each requested UI control or block, search the catalog for its name and semantic equivalents. Inspect Zeta matches before selecting a generic shadcn component, even when the generic name is an exact match.
- Catalog lookup errors block UI work; do not treat a failed command as proof that no Zeta component exists.
- Content tabs, data tables, status treatments, and progress controls are page components; use their Zeta matches instead of generic shadcn when available.
- Status badges, pills, and tags use a closed list of allowed values; never free-edit their labels or invent a new status.
- If a Storybook URL is provided, inspect that exact story and match its variant.
- Read `design-manifest.json` before UI work
- **Do not** edit `src/components/zeta/`, `src/components/shadcn/`, `src/components/shadcncraft/`, or `src/icons/` — refresh via Olympus Design Studio
- Use `lucide-react` only when no DS icon exists in `@/icons/`
- **Token discipline:** do not use ad hoc radius or spacing on page/feature chrome. Radius overrides must use `rounded-[var(--radius-xl)] (choose a concrete exported radius token)`; arbitrary pixel/rem padding, gap, margin, radius, shadow, or width/height values are blockers unless they are documented product content, not UI chrome.

## Agent skills (bundled in `.codex/skills/`)
- `/prototype-setup` — first-time setup orchestrator (reads `.proto/preflight.json`)
- `/design-system-guard` — mandatory before UI/layout changes
- `/design-system-catalog` — resolve Olympus imports before composing UI
- `/prototype-screen-to-page` — add content inside the existing shell canvas
- `/preview-pick` — edit from Proto pick context
- `/audit-design-system` — run before handoff
- `/figma-new` — create a new Figma prototype file

## Preflight

Olympus Design Studio writes `.proto/preflight.json` — read it before setup. Authentication and preflight checks are already handled by Olympus Design Studio; do not repeat them manually.

## Skill resolution (critical)

- Skills for this project live in **`.codex/skills/`** (copied at scaffold). Use those only.
- First-time orchestrator: **`/prototype-setup`**

## Preview pick (Olympus Design Studio ⊹ Pick)

When the user pastes Proto pick context or references `.proto/selection.json`, follow `/preview-pick`; for UI changes, run the design-system guard and catalog search before editing, even when `sourceFile` is resolved; never patch read-only DS dirs (`zeta/`, `shadcn/`, `shadcncraft/`, `icons/`).

## Coding Rules
- Server Components by default — add "use client" only for interactivity
- No inline styles — Tailwind classes only
- No custom radius/spacing decisions on UI chrome. Use Olympus components first; when a wrapper needs shape/spacing, use token-backed utilities, not one-off values.
- Every component gets a TypeScript props interface
- For whole-screen work, follow `/prototype-screen-to-page` for scope and verification. Finish feasible implementation even when the preview is unavailable. Run applicable static and preview checks, fix confirmed defects, and report implementation blockers separately from unverified checks.
- Run `npm run design-system:check` before handoff; `npm run build` runs it automatically.

## On First Launch
- Run `/prototype-setup` for local prototype checks and starter setup.
- For Figma in ODS+ Codex chat, authorize Figma in System setup → Connections and use a new Codex chat. Use the ODS+ Figma tools when advertised. This guidance supersedes the Figma Desktop Bridge instructions in older bundled skills.
- Read the linked file with `ods_figma_read_metadata` or `ods_figma_read_design`. When the user requests edits, use `ods_figma_edit` for the target file. Let the user decide any pending ODS+ approvals in chat.
- Create a Figma file only on a current explicit request and when a file-creation tool is advertised. If creation is unavailable, ask the user to create and link a blank Figma Design file. Treat `CREATE_NEW_FIGMA` as a setup preference and continue code-only work while Figma access is pending.

## Validation before handoff

- Verify each named component import against the file that exports it.
- For a focused edit, run `npm run type-check` when TypeScript changed and `npm run design-system:check` for UI changes; verify the affected live route and changed controls. Run `npm run build` for dependency or build-configuration changes, shell or route architecture, broad changes, production-only behavior, or a PR/release gate. Fix confirmed failures before handoff.

## Interaction verification

- For a focused control change, try one browser interaction and, if input may have missed, inspect the target and try one different input method. Keep unchanged-state waits short (about 10 seconds per attempt). Do not repeatedly relaunch the browser for the same inconclusive result. A failed synthetic interaction alone does not justify changing app state; report an inconclusive interaction as unverified. Fix confirmed runtime or control defects before handoff.

## Additional design skills

- `/design-philosophy` — broad UI direction: purposeful density, hierarchy, minimal chrome.
- `/design-principles` — screen structure decisions: shell boundaries, composition, token-native hierarchy.
- `/design-rules` — hard rules against shell swaps, custom chrome, and Russian-doll nesting.
- `/what-would-cedric-do` — candid design critique for over-nesting and design-system drift.

## Asset discipline

- Use existing assets from `public/illustrations/` for illustration, empty-state, hero, campaign, or product art.
- Use existing assets from `public/backgrounds/` for background art.
- Do not generate, download, or add new image files unless the user explicitly asks for a new asset.
- Search `public/illustrations/` before using any illustration/product art.

## Information discipline

- One fact gets one visible representation.
- Use microcopy to add context, consequence, or next action, not to repeat state, progress, counts, selection, or position already shown by component structure or styling.
- Do not add visible instructions explaining how to use the screen. If the order of interaction is unclear, fix grouping, labels, sequence, defaults, or primary-action placement.
- Do not render tabs, segmented controls, filters, menus, or step navigation with only one real option; show the content directly instead.
- Accessibility-only text is allowed when it is hidden from visual users or adds meaning the visual cannot carry.

## Page grid

- Use `/olympus-grid-system` when choosing column spans, gutters, or responsive grid alignment inside the existing shell.

## Page composition

- Use `/olympus-layout-overview` when choosing page regions, their hierarchy, or their order on narrower screens. Preserve the project shell and the design-system runtime.

## Preview pick

- A pick resolves the edit target and the design-system rules still apply.
- For text-only changes, edit the resolved text source directly. For any UI change, follow `/design-system-guard` and search the catalog for every requested control or block before editing, even when `sourceFile` is already resolved.
- Use a matching Olympus component and include its export/import path in the completion summary. For a catalog gap, follow the approved add-on fallback in `/design-system-guard`.

## Olympus shell and layout invariants (non-negotiable)

Before any layout request, read `shell-constraints.json`, `src/components/ShellLayout.tsx`, and the target route.

- This project uses **Zeta ZMP**. Use only its existing `AppShell` / `SidebarZmp` chrome; never import `AppShellAthenaOS`, `SidebarAthenaOS`, or AthenaOS-specific layout components.
- Preserve the existing screen and its route by default. Add or compose content within the current page; replace a screen, `ShellLayout`, or `src/app/(app)/layout.tsx` only when the user explicitly asks to replace it.
- Pages are canvas content inside the existing shell. Do not add another AppShell in a route or feature. An Olympus OS-Shell layout may be composed inside the existing AppShell through its supported API. Do not recreate, remove, or swap the shell while adding a layout.

## Olympus composed runtime artifacts

- Read `design-manifest.json`. If it declares the `@zetaglobal/olympus/compositions` contract, load `compositionExportContract`; its versioned entries are the source of truth for stable imports, named exports, Figma provenance, and dependencies.
- When a contract entry matches the request, use its declared `import` path and named `export` directly. Use `CardGrid2` or `CardGrid4` with its `items` prop when a published card grid fits. For an individual card surface or file upload, follow the card guidance in `/design-system-guard`.
- If no composition matches, search semantic equivalents and use an existing artifact in this order: `@/components/zeta/` → Olympus patterns → `@/components/shadcncraft/` → generic `@/components/shadcn/` primitives. Inspect Zeta before choosing a generic primitive with an exact name. Wire existing artifacts through data, callbacks, and public props/slots.
- Compose pages from matching Olympus controls and blocks, even when the catalog has no prebuilt whole-screen composition. When a completed catalog search finds no match for a needed control or block, use a package selected under `external` in `libraries.json` within its documented purpose. An `npm` entry with a matching `preset` or `custom: true` records that selection. Keep the Olympus shell and token rules. Use docs-only entries as references. Get explicit approval for any other external package or custom substitute. Edit `libraries.json` only when the user asks to change the project’s add-ons.
- The canonical package imports resolve to the read-only synced Olympus source mirror. Refresh it only through the Olympus Design Studio.
