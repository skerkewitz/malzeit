# Design

## Context

The toolbar (`web/src/ui/Toolbar.svelte`) hides the shapes and Line/Arrow behind `ChoiceMenu`
popovers on small arrows. Routes and pen colours live only in the inspector. Issues #126 and
#127 ask for one row of choices per tool, shown while the tool is active.

## Goals / Non-Goals

**Goals:** a row under the toolbar for the pen, the shape tool and the connector tool; one click
per choice; the same state as the inspector; the quick bar keeps clear of it.

**Non-Goals:** rows for the other tools; fills, outlines, heads or text sizes in a row (the
inspector keeps the full view); changing where the quick bar goes.

## Decisions

- **One component, `ToolRow.svelte`**, placed by `App.svelte` beside the toolbar. It reads the
  engine's state and shows the row for `state.tool`: `pen`, `shape`, or `line`/`arrow`. It has
  `role="toolbar"` and a name per tool ("Pen choices", "Shapes", "Connector choices") so tests
  and screen readers can tell it from the inspector. Its buttons call the same engine methods as
  the inspector (`setShapeKind`, `setTool`, `setConnector`, `setColor`, `setWidth`), so both
  show the same state without extra wiring.
- **The switch becomes `RecognitionSwitch.svelte`**, used by the toolbar and the pen's row with
  the same `recognizing` value and `onrecognize` handler from `App.svelte`. There is one state,
  shown twice.
- **The small arrows stay as plain buttons** ("Choose the shape", "Choose the connector", and
  new "Choose the pen") that pick the tool; the row then shows. The `ChoiceMenu` popovers go
  from the toolbar; the inspector still uses the component.
- **The row's place:** `top: 54px`, centred like the toolbar (which is 10px from the top and
  40px high), so it hangs 4px below it in `.ui-panel` look.
- **The quick bar and the row never show together**: the quick bar shows only with Select and
  Lasso, and picking a drawing tool ends every pinned bar (quick-bar spec). So the quick bar
  cannot end up under the row and its placement bands stay as they are; the page-layout spec
  states the rule and a browser test holds it.
- **The rule which tool has a row** is a small function `rowOf(tool)` in `toolRow.ts`, used by
  both the row and the quick bar, with a unit test.

## Risks / Trade-offs

- The pen's row covers a strip of the board below the toolbar while drawing. → It is as narrow
  as its choices and the same height as the toolbar; strokes can start under it by panning.
