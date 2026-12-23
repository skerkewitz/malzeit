# Proposal

## Why

With one rectangle selected, the inspector shows 14 rows under the single heading "Selection" (issue #292).
Finding one means reading the labels from the top, what belongs together is apart, and "Colour" does not
say what it colours, now that text has a colour too. More settings are coming.

## What Changes

- The inspector's style settings stand in groups by what they are about: Shape, Fill, Outline or Line,
  Text, Size. The labels in a group are short, as the heading says the rest. The tools use the same groups.
- A group can be collapsed, and its heading then shows its values. Each browser keeps which ones are.
  "Collapse all" and "Expand all" are one button beside the title.
- Keep proportions of a shape moves into the group Shape. Notes and images keep it in a group Size.
- Where a text takes its colour from the line or the outline, the group Text says so.
- The settings themselves, the quick bar, files, rooms and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: "Groups in the inspector", "A colour for several groups", "Collapse a group", "Collapsed groups
  are kept" and "Collapse all groups" are new; "Keep proportions in the inspector" names the groups in place of
  the Size section.

## Impact

- `web/src/ui/StyleControls.svelte`, `styleChoice.ts` and `Inspector.svelte`; new `StyleGroups.svelte` and
  `inspectorGroups.svelte.ts`.
- `docs/ui-philosophy.md`.
