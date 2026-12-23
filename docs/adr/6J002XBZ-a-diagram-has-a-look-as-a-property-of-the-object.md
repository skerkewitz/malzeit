# ADR-6J002XBZ: A diagram has a look as a property of the object, and Board is the look of new ones

**Context.** Every diagram was black on white (ADR-6HKVVHXA), and styling was left for later (issue #196). Mermaid
has themes, some 200 variables under them, and style lines in the source for single boxes. Its themes do not fit
the board, and three diagram types ignored malzeit's black and white and kept Mermaid's colours.

**Decision.** A diagram has a look for the whole of it: Board, malzeit's line colours with light fills; Mermaid,
what Mermaid's website shows; or Plain, black on white as before. It is a property of the object, `look`, beside
the source. New diagrams get Board. A diagram without the property is Plain, so that no saved board changes. A
single part is coloured with style lines in the source, and what the source says always wins. A look is one of
Mermaid's themes with variables of malzeit's own. Two sets of colours are fixed in Mermaid: those of the nodes of
a Sankey diagram are set through its configuration, those of the icons in an architecture diagram are replaced in
the drawing. Changing the look sizes the diagram as changing its source does.

**Alternatives.** The look in the source, as Mermaid's `theme` setting: it would go along to a wiki, but malzeit's
own look has no name there, and changing it would write into text people edit. The colours of every part in the
inspector: a control for something that is seldom needed, for more than 20 types with parts of their own. Giving old
diagrams Board as well: boards would change without anybody having asked for it. More looks, such as Mermaid's dark
and forest: some of their text cannot be read on a white board.

**Consequences.** The file format goes to version 18, and an older malzeit refuses such a file and leaves a room
where a newer one joins. A copied diagram pastes into other programs as its source, without the look. A mind map
outside Plain is always coloured, because Mermaid's themes have no grey one. An update of Mermaid has to be checked
in all three looks, and for the icon's markup.
