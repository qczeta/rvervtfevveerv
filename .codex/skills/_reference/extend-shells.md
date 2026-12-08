# Extend a published Olympus block

Use this when a catalog match has fixed sample content or a limited public API. The design-system guard owns component selection and fallbacks.

1. Read the matched file and relevant story or spec. Check whether the export accepts the intended `children`, data, callbacks, or slots. Some exports have baked sample rows or copy.
2. When the public API fits, pass project data and handlers through it. Keep the published component responsible for controls and visual chrome.
3. When a fixed block needs dynamic content, build a feature wrapper in `src/components/features/`. Compose the exported sub-blocks, rows, cells, and controls using the published layout and tokens. Map project data or behavior in the wrapper and mount it in the page canvas.
4. If a needed sub-block is unavailable, use the guard's catalog and fallback process for that piece. Do not patch the synced file or create a second implementation of an existing component.

See [tables and switches](table-and-switch.md) for API and display cases, or [paths and imports](paths-and-imports.md) for project wiring.
