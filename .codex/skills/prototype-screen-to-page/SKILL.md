---
name: prototype-screen-to-page
description: Build or revise a full Next.js screen inside the selected Olympus AppShell, and track and verify its required sections and controls.
---

Use the requested screen or route (`$0` if provided). Preserve existing screens unless the user asks to replace them.

## Scope and reference

- For a Figma frame, follow the Figma implementation workflow. Save the first usable screenshot and inspect the first viewport for layout, density, emphasis, exact copy, and control states. Reuse it across revisions. Fetch again for a changed reference or a specific missing detail.
- When fetching through `functions.exec`, use `// @exec: {"yield_time_ms":60000}` as the first line. If the call yields a cell ID, wait on that ID with `yield_time_ms:60000` until it finishes or fails.
- Before editing a whole screen, register `{items:[{id,label,preview?:{kind,name}}],route?}` with `ods_screen_checklist`. Use 1–8 items with short unique lowercase IDs and distinct labels. For `route`, use a pathname such as `/dashboard`. Group repeated content and track each key tab separately. Prioritize interactions within the six preview checks. Valid kinds are `text`, `table`, `tab`, `disclosure`, and `button`. Use exact visible names. Only a table check can omit the name.
- If the tool is unavailable, emit the same JSON on a plain line starting with `ODS+ checklist: ` and end it with a newline before editing. Reuse locked checklist IDs when continuing.

## Compose the page

- Follow `/design-system-guard` for preflight, component resolution, catalog gaps, and verification. Resolve each distinct block once and check that the chosen export's public props and slots support the requested content, states, and sizing.
- Read `shell-constraints.json` and `src/components/ShellLayout.tsx`. Keep ZMP and AthenaOS shell families separate. Configure the requested shell title, breadcrumb or navigation state through the existing wrapper's public props or slots. Report any needed configuration it cannot expose. Keep global navigation, title bars, breadcrumbs and action bars in the shell, and page content tabs in the canvas.
- Keep routes in `src/app/(app)/`: `page.tsx` for home and `[route]/page.tsx` for a kebab-case route. Before adding a route, confirm `.proto/preflight.json` records `shell.wired: true` or the route-group layout renders `ShellLayout`. For an existing bare route, confirm its matching destination in `(app)` before moving useful content and removing the duplicate.
- Change `ShellLayout.tsx` or `(app)/layout.tsx` only when the user requests a change to the shell or routing. Use the page or `src/components/features/` for product data, feature wiring, and approved fallbacks.

## Compare and deliver

- For visual revisions, inspect the current preview before editing. For new screens, inspect the first render. Reuse a user-provided preview image if it shows the affected state.
- Compare preview and saved reference at the same viewport and initial state. Check shell, spacing, hierarchy, labels, and visible values above the fold, then inspect remaining requested sections. Fix the largest discrepancies in one focused pass and recheck the same viewport.
- Use the guard's live and static checks to confirm behavior. If visual comparison is unavailable, finish feasible work using the saved reference and any browser evidence. Report checks you could not verify.
- Record new routes in the **Prototype-only screens** section of `components.md` with the file, status, Olympus imports, and approved fallbacks. Include the route and material gaps in the handoff.

For a tracked screen, end with a plain standalone line in this format:

```text
ODS+ delivery: {"status":"complete","missing":[],"done":["overview"],"blockers":[]}
```

Choose `complete`, `incomplete`, or `blocked` for implementation status. Use checklist IDs for `done`, feasible unfinished IDs for `missing`, and `{"id":"item-id","reason":"Missing input and what is needed"}` for each concrete blocker. Describe unverified checks in the summary.
