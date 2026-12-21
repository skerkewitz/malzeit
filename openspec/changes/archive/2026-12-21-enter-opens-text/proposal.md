# Proposal

## Why

Enter opens only a selected shape for writing (shape-text spec, "Write in a shape"), so a
selected note or text, the objects that hold text most often, can be opened only by a
double-click, and the quick bar's More menu offers "Edit text" for a rectangle but not for a note
(issue #129, found while building #124). Miro and FigJam edit any selected object with text on
Enter.

## What Changes

- With the Select tool, Enter on exactly one selected note or text opens it for writing, as a
  double-click does. Enter on a shape is unchanged; on anything else, or several objects, it
  does nothing.
- The More menu shows "Edit text" (Enter) for one note or one text too.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection`: a new requirement "Enter to write" next to "Double-click to write".
- `quick-bar`: "The More menu" offers Edit text for one shape, note or text.

## Impact

`web/src/engine/engine.ts` (the Enter key and the engine method behind Edit text, renamed from
`writeShape` to `writeText`), `web/src/engine/tools/select.ts` (one way to open a shape, note
or text), `web/src/ui/Bar.svelte` (the menu item), browser tests in `web/e2e/`.
