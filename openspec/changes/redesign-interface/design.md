# Design

## Context

The controls live in `web/src/ui/`: `App.svelte` owns the state and wires the engine to
`Toolbar.svelte` (tools, colours, widths, files, room, undo), `Inspector.svelte`,
`ZoomDisplay.svelte` and `PeopleRow.svelte`. The engine (`web/src/engine/`) knows nothing of
Svelte (ADR-6HK9Y68F); the UI reads it through `onStateChange` and `onViewChange` and changes the
selection through methods such as `setColor` and `setWidth`.

Prototype D on branch `ui-d-hybrid` (commit 733a35c, on top of prototype C, 19c5a93) already
implements the layout and the quick bar with its pin rules, with the unit tests passing and the
browser tests not updated. Its known rough spots are listed in its commit and under Decisions.

## Goals / Non-Goals

**Goals:**
- Bring prototype D to the quality of the rest of the code: specified behaviour covered by unit
  and browser tests, rough spots fixed, the look built on shared style values.
- Keep the engine free of UI concerns; the quick bar acts on objects through engine methods
  that work like the existing ones for the selection.

**Non-Goals:**
- No overview map, presentation mode or customisable toolbar; they are listed for later in
  `docs/missing-features.md`.
- No new shapes, connector or style properties; the second version brings them, and the
  inspector and the quick bar are built so that they can take more rows and buttons.
- No dark theme, no layout for narrow windows or phones.

## Decisions

**Start from the prototype's commits.** Cherry-pick 19c5a93 and 733a35c onto this branch and
work from there, instead of rewriting from `develop`. The prototype was built against the specs
and passes the unit tests; rewriting would repeat that work. Alternative: build fresh and copy
pieces; rejected because D's pin rules were already checked in the browser.

**Panels as components, placement as plain functions.** `Toolbar`, `MainMenu` (with the board's
name), `BottomBar`, `Inspector`, and `QuickBar`, which owns the selection's bar and every pinned
bar and popover and draws them with `Bar`, `ImageDetails`, `PinnedDetails` and `LinkLine`.
Where a panel goes (above or below the selection, right, left or below for popovers, kept inside
the board) is computed in `placement.ts` from rectangles only, so it can be unit tested without
a browser.

**Engine methods that take ids.** A pinned panel acts on its own objects, not on the selection,
so the engine gets `boxOf(ids)`, `describe(ids)`, `restyleObjects(ids, style)` and
`deleteObjects(ids)`, plus `writing()`. Each records one change through the same path as the
selection's methods, so undo stays per person and room messages are unchanged (ADR-6HM0645P).
`restyleObjects` does not change the style for new objects; the selection's quick bar calls the
existing `setColor`/`setWidth`, which do, as "Changes from the quick bar" asks.

**Positions follow engine events.** The prototype re-reads the selection's box every animation
frame while a bar is shown. Replace that with an engine event, `onDrawn`, after every frame the
engine draws: the engine draws only when the view, the objects, a drag, the selection or the
others' work in progress change, which are exactly the moments a panel can have to move, and an
idle page does no work. View, state and board events alone would miss the live steps of a drag,
which are no board changes. The engine also draws a frame when a drag ends, so that a pan that
changes nothing at its end still brings the hidden bar back.

**Pinned panels watch the board.** `QuickBar` drops a pinned panel when one of its objects is
no longer on the board after any change, local, undone or remote, and drops all pins when a tool
other than Select or Lasso becomes active. Undoing a delete does not bring a panel back: the
spec says the panel goes away, and bringing it back would need a memory of closed panels.

**Rough spots of the prototype.**
- The Details button of an object whose details are pinned does nothing: make it bring the
  pinned popover to the front with a short highlight.
- A pinned bar stays visible while its objects are dragged: hide it during the drag as the
  selection's bar is hidden.
- An image's name and description can be edited in the inspector and in a popover at once: both
  write the same object through the engine, so the last edit wins; this stays.

**Diagrams and images do not hide the colours.** The prototype offered line colours only when
every selected object takes them, which made two requirements that stay unreachable from the
page: a rectangle and a diagram restyled together (`drawing-style`, "A diagram in the
selection") and a rectangle and an image (`images`, "Recolour a mixed selection"). The quick bar
and the inspector offer the line colours when the selection holds an object that takes them and
otherwise only diagrams and images, which keep their look. A note together with shapes still
offers no colours, because the two palettes do not mix.

**Shared style values.** `global.css` holds the look as CSS custom properties: font sizes,
control height, greys, the accent colour, radius, border and shadow. Every panel uses them, so
the inspector, the quick bar and the menus look alike. `docs/ui-philosophy.md` explains the
principles behind them.

**A record for the layout.** The arrangement of the page shapes every later feature, so it gets
a decision record (`python3 dev/new_adr.py`). The record says where things are and why;
`docs/ui-philosophy.md` holds the principles that guide new controls.

## Risks / Trade-offs

- [Many browser tests click the old toolbar or the inspector] → Shared helpers in `web/e2e/` for
  menu items, the quick bar and the inspector's sections, so a later move touches one place.
- [The quick bar covers objects just above the selection] → It can be moved by its grip, and it
  is hidden while drawing and dragging.
- [Windows narrower than about 1000 pixels: the board's name and the toolbar can overlap] → The
  name field shortens with an ellipsis first; narrow windows are not a target.
- [A docked inspector takes 240 pixels permanently] → It can be collapsed, and the choice is kept.
