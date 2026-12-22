# Design

## Context

A note draws its text through `textLayout.ts`: lines are strings in one font, wrapped and shrunk
to fit, and handed to the painter's `text`, which the canvas and the SVG export each implement
(ADR-6HKC2RSF). Shapes use the same layout. While a note is open, a textarea over it holds the
text and the canvas leaves the text out. The text conflict check of ADR-6HVTBDXA compares texts
whole. See proposal.md for the why.

## Goals / Non-Goals

**Goals:**
- A parsed form and a layout of formatted text that links (#150), ticking boxes (#153) and
  shapes and texts (#152) can build on (ADR-6HVXRQRS).
- The same picture on the canvas, in the PNG and in the SVG.

**Non-Goals:**
- Moving plain notes, shapes or texts onto the new layout; #152 does that.
- Links, shortcuts while writing, ticking boxes by click, tables, pictures and code blocks.

## Decisions

**Parsed form and layout in the engine.** `richText.ts` holds blocks (one per typed line:
paragraph, heading, list item with depth and marker) of spans (text with bold, italic, strike,
code flags), and `layoutRich`, which wraps spans into lines of runs and shrinks to fit like
`layoutText`. Each line has its own size and height, so headings are taller; list items hang
their wrapped lines under the text. ADR-6HVXRQRS records this and the alternatives.

**Markdown reader written here.** `markdown.ts` reads only the marks of the issue. Emphasis
follows CommonMark's rules where they matter in a note: an opener is followed by something
other than a space, a closer follows something other than a space, underscores do not work
inside words, a run longer than the delimiter closes it with its first characters, and emphasis
that opens inside is skipped whole while the closer is looked for. Results per position are
remembered and the inner search stops four levels deep, so a long line of stray marks reads
quickly. A library was turned down in ADR-6HVXRQRS.

**Drawing through one new painter method.** `Painter.runs` draws pieces of text each in its own
font, cut to the note. The canvas sets `ctx.font` per run; the SVG writes one `text` element per
run with `font-weight`, `font-style` and `font-family`, placed by its baseline like the plain
text. Bullets are dots, boxes and ticks are paths, strikethrough is a line and code's background
a filled path: both painters draw those already, and no glyph needs to be in the font.

**Font styles in the measure function.** `Measure` takes an optional `FontStyle` as its third
argument; callers that pass none get the plain font, so no other code changes.

**The note property is `markdown: true`, left out when off.** Notes from version 12 files, the
browser's storage, the clipboard and rooms of older browsers have no such property and stay
plain without a conversion step. The format stays at 13, which 0.7.0 introduces; the reading
step of version 13 in `format.ts` says so in its comment. The alternative, `plain: true` with
Markdown as the default, needs the file version wherever notes are read, and room messages carry
none.

**The switch is a style, like the note colour.** `Style.noteMarkdown` (on at load) is applied to
new notes; `setNoteMarkdown` restyles the selected notes through `restyle` (one undo step, one
patch per note) and the open note through the note tool's `styleChanged`. It is offered only in
the inspector, as two segments, Markdown and Plain, so a mixed selection can show neither.

**The textarea while writing.** The open note's field keeps the plain layout of its source, as
today, aligned left for a Markdown note. Its alignment is set each time it is placed, so the
switch flips it while the note is open.

## Risks / Trade-offs

- [The monospaced font of code is a little wider than the body font at the same size] → runs
  are measured in their own font, so wrapping stays right.
- [The SVG uses the canvas's ascent of the plain font for bold, italic and code runs] → the
  difference is below a tenth of a unit at note sizes.
- [Markers, strikethrough lines and code backgrounds are not clipped to the note] → they are
  left out for lines that do not fit, which only happens at the smallest font size.

## Migration Plan

None beyond the format note above: older notes keep their look, and the property is only
written for notes that have Markdown on.
