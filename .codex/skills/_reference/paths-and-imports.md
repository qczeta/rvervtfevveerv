# Olympus project paths and imports

The alias `@/*` resolves to `src/*`. Prefer the direct export path from the local catalog.

| Resource | Path |
|---|---|
| Export index | `design-manifest.json` |
| Runtime version and import roots | `src/design-system/meta.json` |
| Tokens wired into Tailwind | `src/design-system/tokens/` |
| Zeta components | `src/components/zeta/` |
| Published Olympus patterns | `src/components/olympus/` |
| shadcncraft blocks and shadcn primitives | `src/components/shadcncraft/` and `src/components/shadcn/` |
| Olympus icons | `src/icons/` |
| Existing artwork | `public/illustrations/` and `public/backgrounds/` |

The scaffold places routes under `src/app/(app)/layout.tsx` with `<ShellLayout>{children}</ShellLayout>`. The wrapper is `src/components/ShellLayout.tsx`. Check `shell.wired` in preflight and use `shell-constraints.json` to resolve the canvas and chrome boundary. Use page-level components for content within that canvas.

Use the design-system guard for component priority, the card import paths, read-only boundaries, and verification.
