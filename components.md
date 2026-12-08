# Component Registry

Olympus components are **read-only** (synced from git). **Never** edit locally — refresh via Olympus Design Studio.

## Required component resolution

1. Read `design-manifest.json` and resolve `compositionExportContract`. If any contract entry matches the request, **import that composition directly**. Do not substitute or rebuild it from primitives.
2. Otherwise use a suitable existing `@/components/zeta/` assembly.
3. Then consider published Olympus patterns and `@/components/shadcncraft/` blocks.
4. Use generic `@/components/shadcn/` primitives only when no suitable branded component or composition fits.
5. Search the catalog for each requested UI control or block and its semantic equivalents. Zeta must be inspected before choosing a generic component with an exact name. A failed catalog command is not a no-match result.
6. If the user provides a Storybook URL, inspect that exact story and match its component variant.
7. Wire existing artifacts through product data, callbacks, and public props/slots. Use the published artifact whenever a match exists.
8. Compose pages from matching Olympus controls and blocks, even when the catalog has no prebuilt whole-screen composition. When a completed catalog search finds no match for a needed control or block, use a package selected under `external` in `libraries.json` within its documented purpose. An `npm` entry with a matching `preset` or `custom: true` records that selection. Keep the Olympus shell and token rules. Use docs-only entries as references. Get explicit approval for any other external package or custom substitute. Edit `libraries.json` only when the user asks to change the project’s add-ons.

Use `CardGrid2` or `CardGrid4` with its `items` prop when a published card grid fits. For an individual card surface or file upload, follow the card guidance in `/design-system-guard`.

## Prototype-only screens

| Name | React File | Status | Notes |
|---|---|---|---|

## Composed runtime artifacts

Read `design-manifest.json`. If it declares the `@zetaglobal/olympus/compositions` contract, load `compositionExportContract`; when an entry matches the request, use its declared package `import` and named `export` directly. This is mandatory, not a suggestion: never compare it with or replace it with a hand-built primitive composition.
