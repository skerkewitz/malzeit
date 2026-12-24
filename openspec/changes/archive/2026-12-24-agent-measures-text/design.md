# Design

## Context

`join` stays in the room as a process of its own and holds the board (ADR-6HYG7N48). A picture needs an open tab in the
room (ADR-6HZYZN9P). How text is laid out, and where a connector and its texts run, is known only to the app's
engine.

## Decisions

- **The tool estimates by itself** (ADR-6J145SFH). `widths.json` has the width of each character of the four fonts,
  upright, bold, italic and both, written by `dev/measure_fonts.py` from the bundled fonts. Kerning is left out.
- **The layout is written a second time, in Python**: how lines wrap and shrink, Markdown as far as it changes a size, the text
  area of each shape, the way of a connector and the places of its texts. `testdata/texts/cases.json` holds cases with what the app gives
  when it measures with the same table; the app's tests and the tool's both run them, so a change on one side fails a test.
- **The real error is measured in the browser**, by `web/e2e/agent-measures.spec.ts`: widths of 120 texts are off by 1.8% on
  average and 7.1% at most, the height of a text that wraps by 2.5% on average and a line at most, and the size
  of a shrunk text by 0.4% and 2.1%. Chromium on Linux sets each letter on whole pixels, so two browsers differ by up to 4% themselves.
- **A warning holds even if the text is 5% narrower** than estimated; objects have to cover each other by more than 4 units.
- **`estimate` is a key of its own in `read`**, as `goes_by` is, so that nobody takes the width for the property `w`.
- **`change --try` instead of a command that measures one text**: the list is the one that is sent afterwards, so sizes and
  overlaps come together. It goes to `join` as another command, so that a `join` from before this version refuses it and
  does not make the change.
- **Warnings are for the board as this change leaves it.** A connector whose end sticks to a moved object counts as changed.
  Objects that were moved alike are to each other as before, so a frame moved with all it holds (ADR-6J13PW9N) brings only
  warnings about what it meets at its new place.
- **A failure of the check never looks like a failed change**: the change is made by then, so the answer says that the board could not be
  checked.
- **Speed**: objects are looked up in a grid of squares, and layouts are kept between commands. On 2000 objects a small change takes
  0.3 seconds, and one that adds all 2000 takes 1.5.

## Risks

- A deliberate overlap, such as stacked cards, gets a warning. Grouping the objects ends it, and an agent can leave it.
- A new kind of shape has no text area and no outline here until somebody adds them; it is left out until then.
- An object without a font shows in the system's, which counts as Sans here.
