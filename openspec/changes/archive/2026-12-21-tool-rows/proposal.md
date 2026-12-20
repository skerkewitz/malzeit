# Proposal

## Why

A shape other than the last one is two clicks away today, behind a small arrow that is easy to
miss, and the routes of new connectors are only in the inspector (issue #126). Picking another
pen colour while drawing means a trip to the inspector at the right edge, which may be collapsed
(issue #127). Miro opens a panel with all choices when its shape tool or its pen is picked; our
toolbar is at the top, so the panel becomes a row below it.

## What Changes

- While the shape tool, the connector tool or the pen is active, a second row hangs centred below
  the toolbar and shows that tool's choices at once: the six shapes; Line, Arrow and the three
  routes for new connectors; the six colours, the three widths and the recognition switch for
  the pen. One click picks a choice; the chosen ones look pressed.
- The row shows when the tool is picked, by click or key, and goes away with another tool. Like
  every control it does not draw.
- The small arrows beside the shape and connector buttons stay, and the pen's button gets one;
  a click on an arrow picks the tool and so opens its row. Their menus go away.
- Row and inspector show the same style; a pick in either shows in both. The recognition switch
  stays at the end of the toolbar too; both are one switch.
- The quick bar keeps clear of the row: it shows only with Select and Lasso, which have no row.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-tools`: "Choose the shape" and "Choose Line or Arrow" pick from the row instead of a menu.
- `tool-selection`: "Toolbar with the tools" names the row and the pen's arrow.
- `page-layout`: "The controls around the board" places the row; "Controls do not draw" lists it.
- `drawing-style`: the pen's row offers the colours and widths.
- `shape-recognition`: the switch shows in the pen's row as well.

## Impact

- `web/src/ui/`: `Toolbar.svelte` (arrows without menus), a new `ToolRow.svelte` and
  `RecognitionSwitch.svelte`, `App.svelte`.
- Browser tests in `web/e2e/` (`shapes.spec.ts`, `tools.spec.ts`, a new `tool-rows.spec.ts`) and
  the fixture helpers.
- Docs: `docs/ui-philosophy.md`, `README.md`.
