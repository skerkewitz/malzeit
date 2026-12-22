# ADR-6HXAY505: Boxes in shapes and text objects are ticked as in notes, by one search under the pointer

**Context.** Shapes and texts show Markdown (ADR-6HWXVPPZ), so `- [ ]` is a box in them as in a note,
but ADR-6HX080GS let only a note's box be ticked. Issue #205 asks for the same everywhere. Links
already open in all three, also inside a shape without fill, which is otherwise not hit there
(ADR-6HWPPGJK). A shape's text is also optional: an empty one is taken away.

**Decision.** What ADR-6HX080GS says about a note's box holds for a box in a shape and in a text
object with Markdown on: the click, the hand and the tooltip, the lock, the group, and a tick that
changes one line, also when it is undone or meets a colleague's change.

One search finds what Ctrl+click acts on. It takes the topmost object that is hit there or shows a
link or a box there, and looks in that object alone. A box in a locked object is not ticked, and what
lies under it is not either. A link in a locked object still opens.

When a colleague deletes a shape's whole text while a tick is on its way, the text stays deleted, as
a line does that is gone.

**Alternatives.** A search for boxes beside the one for links: no change to links, but the two could
pick different objects at one point. Boxes in filled shapes only: a click inside a shape without fill
would keep going to what is under it, but links there open already, and new shapes have no fill.

**Consequences.** An object type that shows formatted text gets links and boxes together. The limits
ADR-6HX080GS names for changes that cross within a round trip hold here too. Boxes in Mermaid diagrams
are not ticked. This amends ADR-6HX080GS.
