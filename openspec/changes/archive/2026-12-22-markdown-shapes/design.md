# Design

## Context

Notes draw formatted text with `layoutRich` and `drawRich` (ADR-6HVXRQRS); shapes and texts draw
strings with `textLayout.ts` or line by line. See proposal.md for the why and ADR-6HWXVPPZ for the
choices of alignment, headings, switch and defaults.

## Goals / Non-Goals

**Goals:**
- One layout, one drawing and one search for links for the formatted text of all three types.
- Plain text in shapes and texts, and text without marks, drawn and exported exactly as before.

**Non-Goals:**
- Alignment for notes and texts, or a default alignment for new shapes.
- Ticking a checkbox by clicking it (#153).

## Decisions

**Text without marks keeps the plain layout.** `formattedText` gives null when the parsed text is the
typed text without styles, and the shape or text is then drawn as a plain one. The rich layout adds
up the widths of words, the plain one measures whole lines, so sending every label through the rich
one could move a line break. The plain layout therefore stays; dropping it, as ADR-6HVXRQRS thought
possible, would gain little code.

**Each type says where its formatted text lies.** `ObjectDefinition.formatted` gives the layout, its
left edge, its top and, for notes, the box it is cut to. Drawing, links and the browser tests' hook
all use it. Shapes and texts are not cut, as their plain text is not.

**Centred layout.** `layoutRich` takes an alignment. Paragraph and heading lines are centred one by
one; consecutive list items are laid out from the left and moved together by half the room beside
the widest of their lines. A centred line of one run is written into an SVG with
`text-anchor="middle"`, so a bold label stays in the middle where another font is used.

**Growing.** While a shape is written, it grows with the source. On closing, a Markdown shape goes
back to its size before and grows as its formatted text needs: a long address behind a link leaves no
empty room. This is left out when someone changed the shape's size meanwhile.

**The field follows the shape's alignment**, for Markdown too, so that the label does not jump when
writing starts. The field of a text is aligned left as before.

**A link in a shape without fill.** Such a shape is not hit inside. The search for a link counts an
object as hit where its link is, so the link opens; a plain click there does what it did.

**The setting for new objects** is `Style.textMarkdown`. New shapes include those the recognition and
Tidy up make, and new texts include pasted ones.

## Risks / Trade-offs

- [A pasted line such as "# install" shows as a heading] → Plain in the inspector turns it off for
  that text and the next ones.
- [A label such as "# 1" in a new shape shows as a heading] → the same switch; older boards are safe.

## Migration Plan

Format 14 only adds properties. A file of version 13 or older has neither, so its shapes and texts
stay plain and centred without a conversion. An older malzeit refuses files of version 14.
