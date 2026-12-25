# ADR-6J5CE17W: Arrows get their meaning from seven fixed words, offered in the quick bar, or in the tool option bar while the tool stays active

**Supersedes.** ADR-6HXDHHVG

**Context.** Most arrows on a sketch mean "somehow related", and the person drawing does not notice that there is a
choice (issue #216, `docs/brainstorm/shape-and-arrow-meanings_2026-12-22.md`). Connectors can carry text
(ADR-6J5CE18T). An offer of words must not get in the way of someone who draws five arrows in a row in a call. Three
rough versions were tried in the app, and the words went into the connector tool's row for every new arrow. Since then
a tool goes back to Select after one use (ADR-6HZZWB72): the new arrow is selected, the quick bar stands beside it,
and the tool's row is gone.

**Decision.** Arrows get words, and no line styles or heads with a meaning. The set is fixed: yes, no, calls, reads,
writes, sends, depends on. A picked word becomes the text on the line, as plain text and as one change; nothing else
is saved.

An arrow starts at whoever acts: "Service reads Database" points to the database, although the data flows back. An
arrow without a word between two steps means "then". A line without a head means "somehow related". The tooltips of the
words give the rule about the direction.

The quick bar has the words under Word, for every selected connector, loose ones and lines too. That is the way to
them for an arrow just drawn, as it is selected.

While the tool selection lock is on, the tool stays active and nothing is selected. Then the words stand in the
connector tool's option bar. They are grey until an arrow is drawn and then apply to the arrow drawn last, only for a
connector with a head whose two ends stick to objects. The offer ends with the next press on the board, a picked word,
Escape or another tool; there is no timer. Enter opens the arrow for a word of one's own and the tool stays active;
letters stay shortcut keys. There is no switch to turn the offer off, as it is never in the way.

**Alternatives.** A strip with the words beside every new arrow: about 440 pixels wide, so it covers the boxes at both
ends and often the place where the next arrow starts, and it flashes up also for those who watch a shared screen. A
small button "+ word" beside the arrow: takes two clicks and hides the words that are meant to show that there is a
choice. The offer for every new arrow, stuck or not: an arrow that points at something in a screenshot wants no word.
Typing straight onto the new arrow: quicker for one's own words, but `R` after an arrow would no longer pick the
rectangle. Line styles or heads with a meaning: they need a legend, which an exported picture does not have.

**Consequences.** The words are easier to overlook than a strip beside the arrow. The connector's option bar is wide
with them and wraps in a narrow window. The set can be changed later without touching saved boards, but a board does
not know that a text came from the set.
