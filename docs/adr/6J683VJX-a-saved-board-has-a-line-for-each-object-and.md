# ADR-6J683VJX: A saved board has a line for each object and writes the properties of all objects in one order

**Context.** Boards are kept outside malzeit, for example in a Git repository (ADR-6J6642C7). A `.malzeit` file was one line
of JSON. Moving one box changed that line, so Git showed the whole board as changed and could not merge two changes. The
order of an object's properties was not fixed either: a property that was removed and came back, by an undo or from a
room, moved to the end, and opening the file put it back in its place.

**Decision.**

- In a `.malzeit` file, everything at the top has a line of its own. The list of objects, with the entries of the grid and
  the palette, and the table of pictures have a line for each item, in their order. The file ends with a line break. It
  stays JSON, so it needs no new format version.
- An object's properties are written as `id`, `type` and then all others sorted by name (by character code, which is the same
  in every language). Objects inside an object follow the same rule. Lists keep their order.
- The comma between two items stands at the start of the second one's line.
- What opening a file drops is not written: ends and frames that name an object that is not there, and the opacity of a
  group the object is not in. A file that is opened and saved without a change stays the same.
- Only files are written this way. The clipboard, the browser's storage and the messages of a room stay compact JSON, as
  nobody compares them.

**Alternatives.** Indented JSON with a line for each property: moving a box changes only the lines of `x` and `y`, but a small
object takes ten lines, and the diff no longer shows which object it is. A written list of properties in an order that reads
well, such as the place first: every new property would have to be put into it, and one that is forgotten has no place.
Commas at the end of the line, as usual: adding an object on top, the most frequent change, would also change the line
before it, which can be a stroke of thousands of characters.

**Consequences.** A new property needs nothing to get its place. A new thing at the top of the file gets its line by being in
the data. The first save of a board from an older malzeit changes the whole file once. Strokes and pictures are long lines
that nobody can read in a diff. Two people who both add objects on top still get a conflict in Git, in which both lines are
to be kept. On a board of 4,050 objects the lines add 0.2% to the size, and saving takes as long as before.
