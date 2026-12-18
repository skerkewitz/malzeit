# Design

## Context

The engine (`web/src/engine/`) has a board of objects changed through operations with undo
(`board.ts`), tools behind one `Tool` interface (`tools/`), and a text tool that writes in a
`<textarea>` placed over the canvas. While a text is open, its id is in the engine's `hidden`
set and the scene leaves it out. The toolbar renders from `onStateChange`, and one `setColor`
takes the six line colours of `style.ts`. See `proposal.md` for why notes come now, and
`specs/sticky-notes/spec.md` for what they do.

## Goals / Non-Goals

**Goals:**

- A note object that the `.malzeit` format and a later resize can use without a change to its
  shape.
- One text layout for a note, used by the canvas, the hit test and the editing field, so the
  three agree.
- The text tool's editing field shared with the note tool, not copied.

**Non-Goals:**

- Moving and resizing (the selection change).
- A better fit than "largest size that fits": no hyphenation, no balancing of line lengths.

## Decisions

### The note object

```ts
{ id; type: "note"; x; y; w; h; text: string; color: string }
```

`x`, `y` is the top left corner, and `w` and `h` are both 200 for now. Storing both sides costs
nothing and lets the selection change resize notes, also to non-squares, without touching
saved boards. There is no font size in the object: it follows from the text and the size,
every time. A stored size would go stale when the text changes, and the fit would have to be
redone on load anyway.

### Text layout: `fitNote`

A pure function in `note.ts`:

```ts
fitNote(text, w, h, measure) -> { size, lines: string[] }
```

It wraps the text to the inner width (the note minus 16 units of padding on each side) and
searches for the largest font size, up to 32, at which the wrapped lines, at a line height of
`1.25 * size`, fit the inner height. The search is a bisection over sizes between 1 and 32,
about ten rounds, since wrapping changes with the size. Wrapping keeps the line breaks the
user typed, breaks at spaces, and breaks a word that is longer than a line between
characters, as CSS `pre-wrap` with `overflow-wrap: anywhere` does in the field.

Text that does not fit even at size 1 (thousands of characters) is cut at the note's bottom
edge when drawn. This is the floor of the search, not a size anyone reads; the spec's "all of
it fits" holds for any text a note is used for.

The padding (16) and the maximum size (32) are starting values. How a note feels is settled
by the owner's test with a real mouse (task 7.1), as the project's rules ask for behaviour that
has to feel right; the spec fixes only the note's size and that the text fits.

`measure` is the shared measuring function the engine already passes to hit testing. Layouts
are cached per note by `text`, `w` and `h`, because the scene is drawn again on every pan and
zoom.

Alternative considered: a fixed font size and a note that grows taller. The owner chose the
fixed square.

### Drawing

`drawObject` draws a note as a filled rectangle with a soft shadow (a few units of offset and
blur, black at low opacity), then its lines centred horizontally, the block centred
vertically, in `#1e1e1e`, clipped to the note. It gets the measuring function as a parameter,
like hit testing.

The note is filled, so drawing order decides what covers what (spec: "Notes are filled"). The
board is drawn in order already; nothing changes there.

### Editing a note

The note tool writes in the same kind of field as the text tool. The field code moves out of
`tools/text.ts` into `tools/field.ts`: it makes the `<textarea>`, finishes on Escape and on a
blur while the page has the focus, and asks its owner where to sit and how large the font is
whenever the text or the view changes. The text tool keeps its behaviour; its browser tests
show that.

For a note, the field covers the note's inner area, wraps (`white-space: pre-wrap`,
`overflow-wrap: anywhere`), centres its text, and takes its font size from `fitNote` for the
text typed so far, times the zoom. Its top is moved down so that the block of lines is centred,
as on the canvas. The field has no background; the note under it is drawn by the scene.

While a note is open, the scene draws it without its text, so the text does not show twice.
`hidden` becomes `editing`: for a text it still means "leave it out", for a note "leave out its
text". The eraser skips both, as it skips hidden objects today.

### Changes while a note is open, and undo

A new note appears with the click (spec: "Click to place a note"), but undo has to see adding
it as one step together with its first text (spec `undo-history`). So the note tool changes
the board without an operation while the note is open, and records one operation when it
closes:

- Placing: the note is appended to the board's objects at once. On finish, its final text and
  colour are put in place and an `add` operation with that object and its index is recorded.
- Changing: the note's colour is changed in place while open (spec: "Recolour the open
  note"); its text stays in the field. On finish, if text or colour differ from when it
  opened, an `update` operation from the opening state to the final one is recorded.

This is the eraser's pattern: change at once, `board.record` the one operation at the end.
`undo`, `redo`, `setTool` and `destroy` already call the tool's `finish` first, so an open note
is always closed and recorded before the history moves.

An empty note is kept (proposal), so finishing never removes a note.

### Colours and the toolbar

`style.ts` gets `NOTE_COLORS` (six, yellow first) next to `COLORS`. The engine state gets
`noteColor`, yellow on load. The two lists share no value, so `setColor` keeps one signature:
a line colour sets `color`, a note colour sets `noteColor`. Picking a note colour while a note
is open goes through the tool's `styleChanged`, which recolours that note.

The toolbar shows `NOTE_COLORS` with `noteColor` selected while the tool is `note`, and
`COLORS` with `color` selected otherwise; the width buttons are disabled while the tool is
`note`. The note button gets an icon of a square with a folded corner and the title "Note (N)".

### Hit testing

A note is hit inside its rectangle, widened by the reach, like a text box. The note tool looks
for the topmost note under the pointer with no reach, so a click just beside a note places a
new one instead of opening the old one.

### Tests

Unit tests: `fitNote` (a short word at the maximum size, a long text smaller and within the
inner box, typed line breaks kept, a long word broken, the result for an empty text), note hit
testing, the note colours. Browser tests: the scenarios of `sticky-notes` and of the four
modified specs, among them undo of a new note and of a changed one, and that the text tool's
tests still pass after the field moved.

## Risks / Trade-offs

- [The field wraps with the browser's rules and the canvas with `fitNote`, so a line can break
  at another place while typing than after finishing] → Same width, font and wrap rules on
  both; a test types a long text and compares the line count of field and layout. If they
  differ in practice, the field can be given the lines from `fitNote` as its width hint.
- [Re-fitting on every key press is a bisection with measuring] → Ten rounds over a few lines
  is well under a millisecond; the cache covers redraws.
- [`system-ui` differs between machines, so the same note can wrap differently for two
  colleagues later] → As for text; settled when saving and collaboration come.
- [Notes cannot be moved until the selection change] → Decided with the owner; undo and the
  eraser take a misplaced note away.
