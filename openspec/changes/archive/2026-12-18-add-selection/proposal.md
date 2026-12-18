# Proposal

## Why

Everything on the board stays where it was first drawn: a misplaced note, a box that is too
small or a diagram that needs room can only be erased and drawn again. Sketches in a call grow
and get rearranged, so the board needs the editing part of the first version
(`docs/vision.md`): select, move, delete, copy and paste. Two things were put off until
selection exists, and the owner wants them in this change: resizing, and arrows whose ends
stick to shapes so that a diagram stays connected while it is rearranged.

## What Changes

- Two new tools: Select (`V`) and Lasso (`S`). With Select, a click picks the object under
  the pointer and a drag on an empty spot spans a box; holding Alt turns Select into the lasso
  for as long as it is held. Shift adds to the selection or takes away from it. Ctrl+A selects
  everything, Escape clears the selection.
- Dragging selected objects moves them. Handles on the selection resize it; a single line or
  arrow shows a handle on each end instead.
- Delete and Backspace remove the selection.
- Copy, cut and paste through the system clipboard (Ctrl+C, Ctrl+X, Ctrl+V), also between
  tabs and from the Windows clipboard history (Windows+V). Plain text pasted from another
  program becomes a text object.
- Picking a colour or width while objects are selected changes those objects.
- Lines and arrows whose ends are drawn on a rectangle, ellipse, note or text stick to it:
  moving or resizing that object moves the end with it.
- A double-click with Select on a text or note opens it for writing.
- Moving, resizing, deleting, pasting and restyling are one undo step each.

Decided with the owner: resizing and sticky arrows are part of this change; the lasso is its
own tool and also Alt held with Select; the clipboard is the system one, including Windows+V;
the toolbar style applies to the selection.

Out of scope: rotation, grouping, the order of objects (to front, to back), alignment, moving
with the arrow keys, pasting or copying images, copying the board as a picture.

## Capabilities

### New Capabilities

- `selection`: choosing objects (click, Shift, box, lasso, Alt, select all, clear), how the
  selection shows, deleting it, and double-click to write.
- `move-and-resize`: moving the selection, resizing it with handles, moving the ends of a
  line or arrow.
- `clipboard`: copy, cut and paste of objects and of plain text through the system clipboard.
- `connectors`: line and arrow ends that stick to shapes, notes and text, and follow them.

### Modified Capabilities

- `tool-selection`: ten tools; Select and Lasso with the keys `V` and `S`.
- `drawing-style`: the style also applies to selected objects; the toolbar shows the note
  colours when only notes are selected.
- `undo-history`: moving, resizing, deleting, pasting and restyling count as one change each.

## Impact

- Engine (`web/src/engine/`): a selection in the engine state; select and lasso tools; hit
  testing for boxes and loops; transforms of every object type; operations that change many
  objects in one step; bindings on lines and arrows that are kept up to date when their
  targets change; clipboard serialisation.
- UI (`web/src/ui/Toolbar.svelte`): two tool buttons; colours and widths that act on the
  selection.
- The `.malzeit` file format later stores the bindings; no file exists yet, so nothing has to
  be migrated.
- No server change, no new dependency.
- `README.md` describes selecting, moving, resizing, the clipboard and sticky arrows.
