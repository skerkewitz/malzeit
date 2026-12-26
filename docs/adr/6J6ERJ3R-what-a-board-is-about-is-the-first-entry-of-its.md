# ADR-6J6ERJ3R: What a board is about is the first entry of its list, with a property for each tag

**Context.** A board gets a description and tags (issue #527), so that people and coding agents find the right one among many
`.malzeit` files. They have to be in the file, near its start, where a text search finds them without reading the objects. In a room
they have to be the same for everyone, and several people can change them at the same moment.

**Decision.** Both are an entry in the board's list, as the grid (ADR-6HTW09ZS) and the palette (ADR-6HYKMZSK) are:
`{"id": "about", "type": "about", "description": "How login works", "tag:api": "API", "tag:login": "login"}`. A board with neither has no
entry.

Each tag is a property of its own: `tag:` and its lower case, with the tag as it was written as the value. So two people who add
tags at once both keep theirs, and "API" and "api" are one tag without a rule that a room would have to know.

In a file the entry comes before the grid, the palette and all objects. Every entry has a line of its own (ADR-6J683VJX), so the
fourth line of a file with a description names the description and all tags, and `grep '"type":"about"' *.malzeit` lists what the
boards of a folder are about.

Saving to a file asks for a description when there is none. A file without one still opens.

**Alternatives.** A field at the top of the file, beside `objects`: one line earlier and a little plainer, but rooms, undo and the
browser's storage know only the list, and each would need a second way for it. The tags as one list in one property: easier to read,
but of two people adding a tag at once one would lose theirs. The description in the file's name: short, and lost when the file is
renamed. A search or a list of boards in malzeit: the page cannot read a folder by itself, and boards are kept elsewhere (ADR-6J6642C7).

**Consequences.** The file format goes to version 21, so an older malzeit neither opens a new board nor joins its room. The server
needs no change. When several people add tags at once, a board can get a few more than the 20 the controls allow, and all are kept, in a
file too. When two people add the same tag in two spellings at once, the later one shows. Code that takes the board's list from
outside has to know three entries that are no objects (`isObject` in `web/src/engine/grid.ts`, `NOT_OBJECTS` in the agent's tool).
