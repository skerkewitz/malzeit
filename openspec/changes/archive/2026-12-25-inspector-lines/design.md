# Design

## Context

`StyleControls.svelte` serves two callers from one list of settings: `layout="bar"` for the quick bar and the tool option bars, and `layout="panel"` for the
inspector, where it fills a list `rows` of `StyleRow`s that `StyleGroups.svelte` shows in sections. Each `StyleRow` already has a `control`, a `brief` (what a collapsed
heading shows) and `says` (its value in words). The new inspector is close to "every section collapsed, and a click opens the control beside the panel", so
the data is there: `StyleChoice` in `styleChoice.ts` says what the selection shares and stays as it is, but for the cases below.

Constraints from decisions: the inspector is docked at the right, 240 pixels wide, and the quick bar is the short view of the same object (ADR-6HP8KHFY); None as an outline counts only while
the shape has a fill or a text (ADR-6J3V3P0S); a typed number is a preview on the typing person's board alone (ADR-6J5PDGMN); X and Y count from the frame (ADR-6J3H8HCC); objects hold
any colour themselves and the palette is only a choice (ADR-6HYDD9RB).

A prototype settled what can only be judged by using it: the order of the rows, popups that stay open, the look of a selected colour and of the gradient's
bar. It is a page of its own and none of its code is taken over.

## Goals / Non-Goals

**Goals:**

- Every setting of today's inspector has a place, also those the prototype does not show.
- What a setting does, its limits and its previews stay in the code that has them now.
- The quick bar and the tool option bars look and work as before.

**Non-Goals:**

- A floating inspector. In the prototype it is a card over the board, only as tall as its rows. See the first decision.
- A shorter list for objects of different kinds. With a shape, an arrow and a note there are about thirteen rows. That is still shorter than today, and whether it is too long
  is easier to say once it is in use.

## Decisions

### The panel stays docked beside the board

The prototype drew it as a floating card. In malzeit the board ends where the inspector begins, so nothing lies hidden under it, and the overview map, notices, the toolbar, the quick bar and zooming to the
selection all count with that width. A card would need a rule for each of them, and would replace ADR-6HP8KHFY. What made the inspector crowded were its controls, and those go either way. The panel takes
the card's look inside: quiet rows with air between them, and nothing below the last one. Floating can follow as a change of its own.

*Alternative:* float it now. Rejected because it doubles the change and can be judged better once the rows are there.

### Where each setting goes

| Row | Value | Popup |
|---|---|---|
| (below the heading) | `X 650  Y 200  W 200  H 100`, then angle and opacity when set | X, Y, W, H, the proportions lock, angle, opacity |
| Fill | dot and hex, None, Linear, Radial | None, Plain, Linear, Radial; the gradient's bar, swap, and angle or centre and reach; the colours |
| Outline, Line | dot and hex, None | None and Plain, for shapes alone; the colours |
| Text | dot and hex, As the outline | As the outline and Own colour, for shapes; the colours |
| Paper | dot and hex | the colours |
| Shape | small picture and name | the four groups Happens, Exists, Plain and More |
| Corners | `14`, `14, 14, 0, 0`, or Sharp, Smooth | field for all, four fields around a picture; Sharp and Smooth for polygons |
| Arc | `225° to 135°`, and the hole when there is one | start, end, hole |
| Stroke | line in its style, and the width | track and field for the width; style of outlines, style of connectors; Round and Flat ends |
| Shadow | None, Raised, Sunken, Custom | the four; offset, blur, Outside and Inside |
| Shadow colour | dot and hex, only for a custom shadow | the colours |
| Route | Straight, Curve, Elbow | the three |
| Start, End | picture and name of the head, None | the nine heads; At the edge and At its place; Swap heads |
| Font | `Sans 26`, and weight and spacing when set | fonts, size, weight, letter spacing |
| Layout | `Centred, shrinks`, or `Auto width`, `200 wide` | alignment and fit of shapes, width of texts |
| Format | Markdown, Plain, and `code cut off` | the two; Wrap and Cut off |

Rows and popups that hold settings of two kinds, such as Corners for a rectangle and a polygon together, or Stroke for a shape and an arrow, show both parts one below the other. The words stay those of today
("As the outline", not "Same as outline" as in the prototype), because the quick bar uses them too.

### One table of rows, and a popup component that knows nothing about styles

`StyleGroups.svelte` and `inspectorGroups.svelte.ts` go. `inspectorRows.ts` holds the order and works out each row's value from a `StyleChoice` and the drawn objects, in plain functions that Vitest can check without a page. `InspectorRow.svelte`
is the button, `InspectorPopup.svelte` the one popup, and which row is open is one piece of state in `Inspector.svelte`. So "only one is open" cannot be broken. The panel half of `StyleControls.svelte` moves into one component for each popup; its bar half stays.

The popup is in the markup inside the inspector's `aside` and in the browser's top layer, as the floating `Popup.svelte` is now, so nothing cuts it off, and tests still find its controls through the inspector.
`Popup.svelte` itself is not used: it opens below its button, closes with a pick and belongs to one button. The code for placing and for Escape and presses outside is shared with it through functions.

*Alternative:* the popup as a second column that is always there. It would take 256 more pixels from the board for something that is needed now and then.

### A colour popup beside the palette button

`ColorPopup.svelte` puts together what exists: `ColorPicker.svelte` without the RGB and HSL fields, the few colours, `recentColors`, `PaletteAdd` and `PaletteEditor`. `ColorMenu.svelte` stays for the quick bar and the tool option bars. The two differ on purpose
in one point: `ColorMenu` makes the last colour a change when it closes, `ColorPopup` when the pointer is let go. A popup that stays open for minutes must not keep a change from the others in the room, nor from undo. Previews while dragging go through `previewStyle` as now.

Recently used colours are written when the popup closes or its colour is another one (a different row or the other end of the gradient), so that a search on the wheel does not fill the twelve places.

A click on All colours unfolds the palette in place. It is no further popup, so the rule holds, and the board's palette (ADR-6HYKMZSK) stays one click away.

*Alternative:* give the quick bar the same popup now. It is decided later, once this one has been used.

### Bringing an outline back

`outline: "none"` stays as it is stored. The popup of Outline sends None as `{ outline: "none" }`. For a colour or Plain, `{ outline: "solid" }` would also make dashed outlines solid when several shapes are selected. So `StyleChanges` gets `outlined: true`: shapes with None get a
solid outline, all others stay, and it can come with a `color` in one change. New shapes follow the same rule through `styleAfter`. The dashes an outline had before None are not kept, since the file has no place for them, and
ADR-6J3V3P0S promises only the colour and the width.

A width of 0 is turned into `{ outline: "none" }` by the width field of the popup, for the preview as well as for the change. The field in the quick bar and the limits of a width in files do not change.

### Shapes and notes together

`styleChoice.ts` sets `kind` to null for notes among other objects, because the quick bar has one place for a colour. The inspector asks for the two colours separately: `StyleChoice` gets `paper` beside `color`, and only the bar looks at `kind`.
The engine keeps them apart already (`noteColor` and `color`), so a pick for one never reaches the other.

### What stays in the panel

Align, Select connected and Tidy up are actions and have no value a row could show. An image's name and description, a frame's name and grids, and a diagram's source are texts to read and write in place; a popup would only hide them. They keep their
headings, below the rows.

### A new decision record

"The inspector says what the selection is, with one row for each property, and a popup beside it holds the choices." It adds to ADR-6HP8KHFY and does not replace it: the inspector stays where it is and stays the full view.

## Risks / Trade-offs

- [Each change takes one click more] → The quick bar has the frequent ones at the object, and a popup stays open, so a second change costs none. Rows are clickable over their whole width.
- [A popup covers the object that is being changed, when that lies at the right edge of the board] → It is about 256 pixels wide and closes with a press on the board. If it gets in the way in use, the popup can move aside later without a change to the rows.
- [87 browser test files use the inspector] → `web/e2e/fixtures.ts` has helpers for the inspector's buttons, widths and fields. They open the row first, from one table of setting and row, so that most tests stay as they are. Tests of the sections go with them.
- [Between typing 0 and 0.5 the outline is gone for a moment on the board] → That is what leaving the field would make (ADR-6J5PDGMN). The row Stroke must not go while the number is typed, or the field would go with it.
- [Long names and values in 240 pixels, such as "2 fonts, 3 sizes, Semibold"] → The value ends in an ellipsis, and the row's tooltip says all of it.

## Migration Plan

Everything lands in one pull request, since half an inspector cannot be used. Files and rooms do not change, so going back to the version before needs nothing. What the browser kept about collapsed sections (`malzeit.inspector-groups`) is not read any more.
