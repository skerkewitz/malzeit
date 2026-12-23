# ADR-6HZFWS02: A shape's text follows its outline until it is given a colour of its own

**Context.** A shape had one colour for its outline and its text. White text on a dark fill needed a white outline,
and black text in a red outline was not possible, though both are common in architecture diagrams (issue #275).
Shapes on existing boards have to look as before.

**Decision.** A shape can have a `textColor`, any colour as ADR-6HYDD9RB has them. It is left out while the text has
the outline's colour, which is the default and the first choice of the control, "As the outline". Such a text follows
every change of the outline's colour; one with a colour of its own keeps it, and its own opacity.

No text turns white by itself on a dark fill, as the text of a note does. White is one click away, and a converted
Mermaid flowchart gets it where its source gives a dark fill and no text colour.

The text of a connector keeps the colour of its line.

**Alternatives.** Text that turns white on a dark fill: less to click, but shapes on existing boards would look
different, and a text would no longer have the outline's colour that the inspector shows. A text colour that every
shape holds: simpler to read in the file, but a change of the outline would have to change both, and in a room or
with undo the two could come apart.

**Consequences.** A converted flowchart keeps the colours of line and text of each box, which amends ADR-6HYGENM0;
only arrows still have one colour for both. The file format stays version 17, which no release has written yet.
