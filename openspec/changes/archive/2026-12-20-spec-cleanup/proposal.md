# Proposal

## Why

The review of the capabilities on 2026-12-20 (issue #51) found rules stated in several specs at
once: where a control sits, that keys go into a focused text field, that controls do not draw,
the size limits on room pictures, and that a kept room copy is offered again. One interface
change had to touch twelve specs for that reason, and the next change (search) would add a
tenth copy of the key rule. This change gives each rule one home before more changes pile on.

**No behaviour changes.** Every requirement that is removed or shortened here is still stated,
with its scenarios, in the requirement that takes it over. The app, the server and the tests
stay as they are, apart from a browser test title and a comment that name a requirement or
scenario that moved.

## What Changes

- Where a control sits is stated only in `page-layout`, `inspector` and `quick-bar`. The
  placements repeated in `tool-selection`, `undo-history`, `canvas-navigation`, `rooms`,
  `sticky-notes` and `board-files` give way to a reference. `page-layout` gets a requirement
  for the controls at the bottom left, the one placement that was only in `undo-history` and
  `canvas-navigation`. `board-export` already points to `page-layout` for its menu item and
  needs no change.
- One requirement in `page-layout`, "Keys go into a focused text field", replaces the key rules
  of the name field (`page-layout`), the inspector's text box and image fields (`inspector`),
  the Details popover (`quick-bar`), notes (`sticky-notes`), texts (`text-tool`), shapes
  (`shape-text`) and the tool keys (`tool-selection`). That Enter starts a new line in a shape
  stays in `shape-text` as a requirement of its own, and that Enter and Escape leave the name
  field stays in `page-layout`'s "Rename the board".
- "Toolbar does not draw" (`tool-selection`) joins "Controls do not draw" (`page-layout`).
- The limits on room pictures (4 MB a picture, 100 MB a room) are stated only in `server`;
  `images` points to "Limits on room pictures" there.
- That malzeit offers a kept room copy again when the room is gone is stated only in `rooms`
  ("A room that is gone"); `board-storage` keeps the part about keeping the copy.
- `quick-bar` points only to `drawing-style` for diagrams and images keeping their look.
- `openspec/config.yaml` gets a rule for specs, so that later changes keep placements and the
  key rule in their one place.

Left for later, as the issue says: making `connectors` the home of lines and arrows (the
connectors change of the second version), new capabilities for arranging, layout aids, frames
and search, and the plain white canvas in `canvas-navigation`, which a grid will change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: gains the bottom left controls and "Keys go into a focused text field";
  "Controls do not draw" covers the toolbar; "Rename the board" takes Enter and Escape.
- `tool-selection`: the toolbar's place and the toolbar's no-drawing rule move to
  `page-layout`; the tool keys point to the text field rule.
- `inspector`: its key rules move to `page-layout`.
- `quick-bar`: the Details popover's key rule moves to `page-layout`; the reference to
  `images` for diagrams and images keeping their look goes.
- `sticky-notes`, `text-tool`: their key rules move to `page-layout`; note colours no longer
  say where they are offered.
- `shape-text`: the key rule moves to `page-layout`; Enter for a new line gets its own
  requirement.
- `undo-history`, `canvas-navigation`: the undo, redo and zoom controls' place moves to
  `page-layout`.
- `rooms`: Share, Leave, New room and the people in the room point to `inspector` and
  `page-layout` for where they are.
- `board-files`: the board's name points to the name field in `page-layout`.
- `images`: the picture limits point to `server`.
- `board-storage`: the offer of a kept room copy is left to `rooms`.

## Impact

Only `openspec/`, one browser test title in `web/e2e/` and a test comment that cites a
requirement name. No code, API or file format changes. Pull request #65
(adjustable limits) edits the `server` spec's limits; this change does not touch `server`.
