# Tables and status treatments

**Zeta first.** For data tables and status labels, search the Zeta catalog and published Olympus compositions before considering shadcn core. Read the selected component's API and inspect its exact Storybook story when the user provides one.

## Required lookup

Search each requested pattern with its common catalog names:

- Data table: `DataTable`, `Table`, and the product/domain table name.
- Status treatment: `Status`, `StatusBadge`, `Badge`, and `Tag`.
- Table controls: `Pagination`, `Column Selector`, `Checkbox`, and `Button` as applicable.

Prefer the Zeta component whose API and Storybook variant match the requested presentation. A generic table with the same label is not an adequate replacement for a published Zeta data table. Status labels must use Zeta's published icon, color, and variant treatment where available. Do not invent a nearest-value approximation when the Zeta progress component does not support the requested value; find the correct Zeta progress variant or stop and report the gap.

If a Storybook URL is provided, inspect that exact story before coding. If it is unavailable, inspect the local component source and local story metadata. Do not claim an implementation matches a story you could not inspect.

## Fallback order

Only after successful searches confirm that no suitable Zeta component or published Olympus composition exists:

1. Check for a matching `shadcncraft` block.
2. Use a generic shadcn primitive if it directly meets the need.
3. If no existing Olympus export fits, apply the approval rule in `.codex/skills/design-system-guard/SKILL.md`. A package explicitly selected in `libraries.json` is approved for its documented purpose.

A failed catalog command, invalid flag, or unavailable manifest does not count as a completed search and does not authorize falling back to shadcn.

## Blockers

- Raw HTML tables or CSS-grid table imitations when an Olympus table exists.
- Generic shadcn table, badge, or tabs when a suitable Zeta export exists.
- Hand-built status pills or status icons that diverge from Zeta's published treatment.
- Guessing component props or claiming a Storybook match without checking the source/story.

After implementation, run `npm run design-system:check`.
