# ADR-6J34Q8J8: A refusal says why in a header, for programs

**Context.** The server refuses with a status and an English sentence. The page had only the status to
go by, and one status has several reasons: 413 for a full board, too many objects, and a change too
large to send; 503 for a server whose rooms are all in use and for one where too many new rooms wait to
be joined. So the page told people with an empty room that it was full (issue #377), and people who
only had to wait a minute that every room was in use (issue #378). A proxy in front of malzeit answers
with the same statuses and knows nothing of rooms.

**Decision.** A refusal whose reason the page needs carries the header `Malzeit-Refusal` with one word:
`request-too-large`, `too-many-patches`, `too-many-objects`, `board-too-large`, `rooms-in-use` or
`rooms-waiting`. The status and the sentence stay as they are. A word never changes its meaning; new
ones may come. The page chooses its message by the word. Without one, or with one it does not know, it
says only what it does know: that the server did not take the change, or started no room.

**Alternatives.** Comparing the sentences: every change of wording would break it. JSON as the body of
a refusal: clean, but it replaces the page of text a refusal has had so far, for tools as well. A status
of its own for each reason: the standard has none that fit, and older pages know 413 and 503 and would
say less about any other.

**Consequences.** Older pages and the coding agent's tool see the status and sentence they know and
ignore the header. A new refusal that the page should explain needs a word in the server and a message
in the page; one it cannot explain needs neither.
