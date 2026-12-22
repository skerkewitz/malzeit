# ADR-6HVTBDXA: A text changed by two writers is noticed and the second writer chooses, without CRDT or locks

**Context.** In a room the last value of a property wins (ADR-6HM0645P), and an object's text
is one property. A text travels when its writer finishes, so when two people write in the same
note, the one who finishes later replaces the other's text, and neither sees it (issue #47).
For a short note that is tolerable. Texts in shapes are on the board now, and formatted text
with Markdown (#82) will make texts longer and the loss more painful.

**Decision.** Text conflicts are made visible and the second writer decides; the room's rules
stay as they are. While someone writes in a note, a shape or a text, the others see the object
outlined in that person's colour with their name. The id travels in the presence message,
next to the pointer. When the object's text changes in the room while a field is open, the
field says who changed it. When the writer finishes and their text differs from both the text
they opened and the text the object has now, it is not sent. A dialog asks whether to keep
their text, the other one, or both, where both puts their text into a copy of the object next
to it. Escape keeps both. Everything else they changed while writing is sent as usual. Texts
are compared whole, so the check does not depend on what a text means and works unchanged for
formatted text. Undo keeps the rule of ADR-6HM0645P: undoing one's own text step puts one's
old text back, also over a later text of someone else.

**Alternatives.** A CRDT for text, such as Yjs: two people could type in one text together,
but it adds a library and a second model of the board, which ADR-6HM0645P already turned down.
A lock while someone writes: no conflict at all, but a lock left behind when a browser goes
away, and it stops a colleague from fixing a typo during a call. Merging the two texts by
lines and asking only when the same lines changed: it fits Markdown, but a merge can surprise
people, and the question is needed anyway. It can be added later in the same place. Keeping
the writer's text in a copy without asking: it never interrupts, but it leaves duplicates
nobody chose. Overwriting as before and saying so afterwards: the least work and the weakest
protection.

**Consequences.** A real conflict interrupts the second writer with a question. The outline
makes such conflicts rare, because people see that someone else is already writing there.
Presence messages carry one more field, which the server checks. Older browsers leave it out,
and their writing shows no outline. Frame names and diagram sources are not covered: frame
names are short, and a diagram's source already shows to the others while it is edited.
Nothing new is saved, so the file format does not change. This amends ADR-6HM0645P.
