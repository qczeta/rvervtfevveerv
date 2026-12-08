---
name: preview-pick
description: Edit an element selected with Olympus Design Studio Pick. Resolve editable text or component props from its selection snapshot.
---

Read the request's pick snapshot first. Use `.proto/selection.json` when the request supplies no snapshot. For `Picked elements (N):`, apply the request to each targeted entry in `elements`. Keep the edit scoped to the selection unless the user requests a broader change. Limit source lookup to the listed paths and the owning file's direct parent or child import if needed. Skip repository scans, snapshot directory searches and repeated `data-figma-id` lookups.

## Choose the edit path

- **Plain text only.** With `editPolicy: editable` and a resolved `textSourceFile` and `textSourceLine`, read only that source location after the snapshot and change the literal. Keep the markup and props. Batch exact replacements in the same file. For an unresolved text location, ask for a pick of the text. Skip setup, the design-system guard and catalog lookup for this path.
- **Controlled status.** If `textEditPolicy` is `controlled-status` or the UI is a status badge, status pill, or tag, use the owning prop with an exact value from `componentApiChain[].propConstraints`, including any prefix such as `Type=Archived`. If absent, inspect the listed component source and its local type or option declarations. Leave the value unchanged if the allowed list is unavailable or excludes the request.
- **Public component configuration.** Follow `componentApiChain` from child to parent and inspect the owning component's public API in the listed source. Find its usage at `ownerSourceFile` and `ownerSourceLine`. Use a supported prop first, including for default text in read-only chrome. If props cannot represent the structure and the component accepts `children`, compose existing Olympus components in that slot.

For UI changes, follow `/design-system-guard` and resolve each requested control or block in the catalog even when its usage is known. Use a matching export in the editable usage and name its import in the handoff. Use the guard's fallback rule for gaps.

## Respect the edit policy

An editable file comes from `textSourceFile` or `sourceFile` and its listed line. Generated design-system files are read-only regardless of the pick. For `design-system-readonly`, treat source and catalog files as API references. Try the owning prop or slot path first. If the API has no supported route or the editable owner cannot be resolved, summarize `editGuidance` and the applicable design-system refresh or approved feature extension. For `unknown`, use the pick resolver fallback and ask one question only if the target remains unresolved.

Confirm in one line with `✔ preview-pick — edited — [result]` or `✔ preview-pick — blocked — [reason]`.
