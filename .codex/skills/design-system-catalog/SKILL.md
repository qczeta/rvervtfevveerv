---
name: design-system-catalog
description: Resolve Olympus component, token, icon, or layout imports from the local catalog, or list catalog groups on request.
---

Use the current preflight result or read `.proto/preflight.json` if needed. Follow `/design-system-guard` for UI changes, catalog errors, and fallback decisions.

For a lookup, pass the requested name. Try a nearby product term or synonym if needed. Use the catalog import path and verify the export in the runtime module.

```bash
node .codex/skills/scripts/catalog-search.js "Search term" --project "$(pwd)" --limit 5
```

`--query "Search term"` is also supported. Omit the term for a requested catalog overview. For spacing, radius, or grid values, use `src/design-system/tokens/`. Inspect the local export rather than fetching token values or icons from Figma.

Report the export and import path, plus gaps relevant to the lookup. Keep design-system primitives in the manifest. Record feature routes under **Prototype-only screens** in `components.md` when using `/prototype-screen-to-page`.
