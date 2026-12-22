# ADR-6HWXVPPZ: Shapes and texts read Markdown by a switch, and a shape's text is centred or aligned left

**Context.** Notes read Markdown (ADR-6HVXRQRS), with links (ADR-6HWPPGJK) and writing keys
(ADR-6HVZZK1N). Issue #152 brings it to shapes and texts and left open how a formatted text lies in
a shape, whose text was always centred; what a heading is in a text object, which has one font size
and no box to wrap in; and what existing objects and new ones get.

**Decision.** Each shape and text has Markdown on or off, stored as `markdown: true` and left out when
off, as on notes. Existing ones have it off. New ones have it on; shapes and texts share that
setting, and notes keep their own.

Each shape has its text centred or aligned left, with Markdown on or off, stored as
`textAlign: "left"` and left out when centred, the default. Centred Markdown centres paragraphs and
headings line by line; list items that follow each other are one block, aligned left inside, and the
block is centred.

In a text object the size is that of the body. Headings are larger by the factors of notes, lines
break only where typed, and the object's box is that of the formatted lines.

A text without marks, lists or links is drawn by the plain layout even with Markdown on, so that new
labels look and export as they always did. The plain layout therefore stays, which ADR-6HVXRQRS had
left open. Both properties belong to file format 14.

**Alternatives.** Aligning Markdown in shapes left as in notes: the simplest, but turning Markdown on
would move a one-word label to the edge. Centring without a setting: enough for labels, but a box
with a few lines of text reads better aligned left. Headings in texts that are only bold: the box
changes less, but `#` would mean something else than in notes. Markdown always on, without a switch:
labels such as "# 1" on old boards would change. Markdown off for new shapes and texts: safe for such
labels, but few would find it.

**Consequences.** A new or pasted text that starts with "# " shows as a heading until Plain is picked.
Malzeit 0.7.0 and older refuse files of format 14. The alignment is a property of shapes alone;
notes and texts could take the same one later. The search for a link under the pointer also looks
inside shapes without fill, which are otherwise not hit there.
