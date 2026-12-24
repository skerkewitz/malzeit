# ADR-6J37SAJG: A Mermaid source that is too long stays in the page until it fits or is discarded

**Context.** A diagram's source has at most 50,000 characters, as many as Mermaid itself draws. A longer text typed or pasted
into the source editor stayed there while the diagram kept its old source, and was gone without a word once the editor closed
(issue #379). Many things close the editor: Escape, a click beside the diagram, a tool, undo, saving, someone who locks the
diagram (ADR-6HZZE9HR). A source with an error has no such problem: the board takes it, the editor may close, and opening it
again shows the text and the error.

**Decision.** A text that is too long behaves like a source with an error, as far as it can. The editor and the inspector
say what is wrong as soon as it is, and nothing stops the user from closing. The text stays in the page beside the diagram, a
message says that the diagram kept its last source that fits, and opening the source again shows the text with its message.
Discard gives it up. It is not saved, not sent to the room and not kept when the page closes.

**Alternatives.** A question on closing, "Drop the text?": it would come up in the middle of undo, saving or picking a tool,
which have closed the editor by then. An editor that refuses to close: the engine ends the edit, and the editor never decides
that (ADR-6HZZE9HR). Cutting the text at the limit: it would break the source and lose the rest. Taking it onto the board
as it is: every reader of the format refuses such a source, and the file with it.

**Consequences.** For a while a diagram has two sources, and the kept text can be older than a change made by someone else.
The editor therefore always says that the diagram has another one, and Discard leads to it. A reload loses the kept text.
The mind map editor holds one short name and no source, so it refuses what has no room and says why.
