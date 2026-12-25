# Proposal

## Why

The inspector shows every choice of every setting at once: for one rectangle that is dozens of buttons and fields in 240 pixels. In use it
feels like a closet into which everything was put to make the room tidy. What an object *is* cannot be read from it at a glance, although that is
what one looks at it for most of the time. A mockup on a malzeit board and a clickable prototype settled another way: the panel says what the
object is, and the choices come when they are asked for.

## What Changes

- **One row for each property.** A row has a name, a small preview and the present value, such as `Outline ● #e03131` or `Stroke ── 3`. A click
  anywhere on it opens the choices in a popup to the left of the panel. The panel itself has no swatches, shapes, tracks or style buttons any more.
- **One popup at a time.** Changes in it apply at once and it stays open while one tries things. Another row switches it; Escape, the same row or
  a press elsewhere closes it. A popup never opens a further one: a setting that needs one gets its own row.
- **Colours come first**, one row each: Fill, Outline (or Line), Text and Paper. The value is the colour as `#rrggbb`, with two more digits only when
  it is see-through.
- **One colour popup** for all of them, with the few colours, the recent ones and the picker in one place. For a fill it also has None, Plain, Linear
  and Radial, and both colours of a gradient on a bar.
- **None is a colour of the outline**, no longer a style. Typing 0 as the width means the same. Without an outline there is no Stroke row. Picking a
  colour brings the outline back, solid and as wide as it was. Where None cannot be picked it is shown, greyed out, with the reason.
- **Size, font, weight and letter spacing** are one row, Font; alignment and fit are one row, Layout; width and style are one row, Stroke.
- **Position, size, angle and opacity** are one quiet row below the name of the object.
- **The short ID moves** from the heading into a menu with three dots beside it.
- **BREAKING** (for habits, not for files): the sections of the inspector go, and with them collapsing them and Collapse all.
- With a note among shapes, lines or texts, the inspector now has rows for all their colours. Until now it left them out, as one row of swatches could not
  say whose colour it meant.
- In the inspector a colour is one change when the wheel or slider is let go, no longer when the picker closes, since the popup stays open.
- The inspector's colour popup has a field for hex, which also takes `rgb(…)` and `hsl(…)`, but no separate RGB and HSL fields. The picker of the quick bar
  keeps them.

What stays as it is: the quick bar and the tool option bars, the header, the place of the panel beside the board, Align and Select connected, the fields of
an image, a frame, a diagram and the room, the file format, and what each setting does.

No new or changed key. In a popup Escape, Tab, Enter, Space and the arrow keys do what they do in every popup.

Not part of this change: gradients on outlines and texts (issue #522), right-aligned text in shapes (issue #523), more fonts, a shorter list for objects
of different kinds, and the new colour popup in the quick bar.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: rows and popups take the place of the sections and their controls. Every setting it has today keeps a home.
- `drawing-style`: where the colours, fills and outline styles are offered; None goes from the outline styles to the outline's colour; when a colour picked in
  the inspector becomes a change, and when it counts as recently used.
- `sticky-notes`: "Note colours" says where the six are offered.
- `page-layout`: the inspector's popup is among what may lie over the board.

## Impact

- `web/src/ui/`: `Inspector.svelte`, `StyleControls.svelte` (its panel half goes), `StyleGroups.svelte` and `inspectorGroups.svelte.ts` (go), `SelectionHeading.svelte`,
  `ObjectId.svelte`, `PlaceFields.svelte`, `OpacityControl.svelte`, `MindmapFields.svelte`, and new components for the row, the popup and the colour popup.
- `web/src/engine/`: a colour for shapes without an outline also brings the outline back. No new property and no new file version.
- Browser tests: some 100 files name the inspector, and those that click a setting there have to open its row first.
- `docs/ui-philosophy.md`, `docs/glossary.md` and its pictures, `guide/pages/` and its pictures, and a new decision record.
- The server, rooms, the agent's tool and `.malzeit` files do not change.
