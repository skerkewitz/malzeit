# ADR-6J149YDE: The tool or drag that reads a key says what it does, and one line shows it

**Context.** Shift, Ctrl and the keys of a polygon change what the present action does, and nothing on the page said so (issue #339). A
list of keys in the interface would have to repeat what the engine decides: Shift does nothing for a circle, and Ctrl nothing on a
board with nothing to snap to. Such a list goes wrong with the next change of a tool, and nobody notices.

**Decision.** Each tool gives its hints as data, the keys and a few words, from beside the code that reads the key. The engine tells
them to the page together with which key is held, and one line at the bottom centre shows them while the action goes on. The mind
map editor's line is the same component. The hints depend on the action and never on the keys that are held, so the line stays still
under the hand. The drags of the Select tool are a closed list, and a new one does not compile without its hints. A unit test makes
each drag with and without each key and compares the outcome with the hints.

**Alternatives.** A table in the interface: shorter, but wrong as soon as a tool changes. Hints at the pointer: closer to the eye,
but over the drawing, and in the way of the guides. A line for each active tool, also before the press: it would
be there most of the time, and people stop reading it.

**Consequences.** A new key in a drag brings its hint and its case in `web/tests/key-hints.test.ts`. The words are English and live
in the engine. Keys that count before a press, such as Alt for a lasso, are not in the line.
