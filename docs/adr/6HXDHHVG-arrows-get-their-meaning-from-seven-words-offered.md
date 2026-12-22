# ADR-6HXDHHVG: Arrows get their meaning from seven words offered in the tool's row, not beside the arrow

**Context.** Most arrows on a sketch mean "somehow related", and the person drawing does not notice
that there is a choice (issue #216, `docs/brainstorm/shape-and-arrow-meanings_2026-12-22.md`). Connectors
can carry text (ADR-6HXBF8E1). An offer of words must not get in the way of someone who draws five
arrows in a row in a call. Three rough versions were tried in the app.

**Decision.** Arrows get words, and no line styles or heads with a meaning. The set is fixed: yes, no,
calls, reads, writes, sends, depends on. A picked word becomes the text on the line, as plain text and as one
change; nothing else is saved, and the file format stays as it is.

An arrow starts at whoever acts: "Service reads Database" points to the database, although the data
flows back. An arrow without a word between two steps means "then". A line without a head means
"somehow related".

The words stand in the connector tool's row under the toolbar. They are grey until an arrow is drawn, and
then apply to the arrow drawn last. They are offered only for a connector with a head whose two ends
stick to objects. The offer ends with the next press on the board, a picked word, Escape or another
tool; there is no timer. Enter opens the arrow for a word of one's own and the tool stays active; letters
stay shortcut keys. For existing connectors, loose ones and lines too, the quick bar has the same words
under Word. There is no switch to turn the offer off, as it is never in the way. malzeit has no
help page yet, so the rule about the direction stands in the tooltips of the words.

**Alternatives.** A strip with the words beside the new arrow: closest to the hand, but about 440
pixels wide, so it covers the boxes at both ends and often the place where the next arrow starts, and it
flashes up at every arrow, also for those who watch a shared screen. A small button "+ word" beside the
arrow: covers little, but takes two clicks and hides the words that are meant to show that there is a
choice. The offer for every new arrow: simpler to explain, but an arrow that points at something in a
screenshot wants no word. Typing straight onto the new arrow: quicker for one's own words, but `R` after an
arrow would no longer pick the rectangle. Line styles or heads with a meaning: they need a legend,
which an exported picture does not have.

**Consequences.** The way to the words is longer than to a strip beside the arrow, and they are easier to
overlook. The connector's row is the widest of the rows and wraps in a narrow window. The words are not in
the inspector's tool section, unlike the row's other choices, since they belong to an arrow that is
drawn and not to the next one. The set can be changed later without touching saved boards, but a board
does not know that a text came from the set. The help page (issue #219) takes over the explanation of the
rules.
