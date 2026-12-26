# Design

## Context

The grid and the palette are entries in the board's list of objects that nothing on the canvas sees as one (ADR-6HTW09ZS,
ADR-6HYKMZSK). A file has a line for each entry and each object (ADR-6J683VJX).

## Goals / Non-Goals

**Goals:** the right one of many files can be told from its description and tags alone, without malzeit; nobody loses a tag when
two add some at once.
**Non-Goals:** storing, listing or searching boards in malzeit; a thumbnail.

## Decisions

**An entry `about`, with a property for each tag** (ADR-6J6ERJ3R). Its line in a file is the first of the objects:
`{"id":"about","type":"about","description":"How login works","tag:api":"API"}`.
**The property of a tag is its lower case.** So "API" and "api" are one tag by themselves, also when two people add them at the
same moment, and a search for `"tag:api"` finds both spellings. A tag that is there keeps its spelling when it is added again.
Of two spellings added at the same moment, the room takes the later one, as with every property (ADR-6HM0645P).
**Tags show in the order of the alphabet.** An order of their own would need a place for each, and nobody needs it.
**The dialog keeps only what was changed in it** and lays that over what the board has now. A tag that a colleague adds while it is
open shows at once and is not lost when it is confirmed.
**Limits:** 500 characters, 30 for a tag, 20 tags. The dialog and the agent's tool hold all three. Data from outside is refused for a
text that is too long, but not for too many tags: two people can add the 20th and the 21st at the same moment, and
a file that malzeit wrote has to open. The palette does the same.
**One confirmed dialog is one change.** While saving it comes before the file is made, so it stays on the board when the browser then
does not save the file.
**In Zen Mode saving asks as well.** Ctrl+S works there, and dialogs show there. What was confirmed is then a change of the board,
one the person asked for.

## Risks / Trade-offs

- [One more step before the first save, in a call] → One short text; Tab and Enter lead on to Save.
- [Somebody types "x" to get past it] → Accepted. A text that says little can be changed at any time.
- [Agents and scripts that write `.malzeit` files may leave it out] → Such files open; the next save asks.
