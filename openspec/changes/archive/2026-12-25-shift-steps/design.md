# Design

## Context

Every place where Shift or Ctrl changes a step, or could:

| Where | A step | With Shift before | Now |
|---|---|---|---|
| Width control: click, drag, wheel, arrow keys | one stop | 0.1 | two stops; Ctrl 0.1 |
| Fields for a number: exact width, exact text size, corner radius, text width, X, Y, W, H, an image's angle, a frame's grids | 1, for the width 0.1 | the same step | ten steps |
| Colour picker: arrow keys on the wheel and the sliders | 1 | 10 | unchanged |
| Arrow keys on the board | 1 unit | 10 units | unchanged |

The five text sizes are buttons, the picker's fields for RGB, HSL and opacity do not step, and the zoom has no other step
with a key held. PgUp and Shift+PgUp are two commands, to the front and one forward, and no step of a value.

## Decisions

- **The rule** is ADR-6J3YG1G5.
- **Two stops for Shift.** The stops grow by a ratio, so two of them are about twice the width everywhere: 1, 2, 4, 8, 16. Ten
  stops would be the whole track. In a drag every second stop from the thin end counts, and the last one, so that 24 can be reached.
- **Ctrl counts when both are held on the track**, since who asks for an exact width does not want a stop.
- **Fields.** The browser steps by one whatever is held, so `typedField.ts` does the ten steps and sends the events the browser
  sends after its own. Every field for a number gets it there.
- **Ctrl beside the track.** Over the field next to the track Ctrl with the wheel does nothing, or a hand that slips would zoom the page.

## Risks

- Who is used to Shift for a fine width gets two stops. The tooltip names both keys, and the change is undone like any other.
- macOS takes Ctrl with an arrow key for itself; Command works, as everywhere in malzeit.
