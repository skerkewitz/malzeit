# Design

"A relationship between objects is a property of the dependent object, and what follows from it is
derived on every board" (ADR-6HRMMRE9) decided the frame: a flat list, an order key, no new patch
kinds. This change settles the rest; what lasts is in ADR-6HTF8BQ9.

## Groups

An object holds `groups`, the ids of its groups with the innermost first. There is no group object.
`Groups` in `groups.ts` reads them once for a board and answers what a click picks.

- Which group the user is "in" is not state of its own: it follows from the selection. If the
  selected objects are a part of a group, clicks pick within the smallest such group.
- A group with one member, or with the same members as the group inside it, is ignored, so
  deleting members needs no cleaning up.
- Two people who group at once can leave groups that share only some of their members. Those
  count as one group at the outermost level, so a click never picks half of what belongs together.

## Drawing order

`order` is a fractional index. Objects without a key stand between the keys below `a0` and those
above it, in their order from the list, so boards that were never reordered hold no keys. The list
stays as the server has it; the browser sorts it for the screen, the tools and files. A patch that
puts an object into the list names its place there and not the one on screen.

- To the front or back sets one key for each selected object.
- A step between two objects without keys has no room for a key: the objects on the smaller side
  get keys too. On a large board that can be many patches once, and one afterwards.
- A step passes the next object that overlaps the selection. Past any other, nothing would change
  on screen, and on a board of thousands of strokes the key would seem dead.
- A new object gets a key above the highest one, if there is one above the middle.

## Lock

`locked` on an object counts for its whole outermost group, so a group never moves in part. Locked
objects can be selected by a plain click, alone, because there has to be a way to unlock them; no
command but copy, duplicate, export and unlock acts on them. A drag on one draws a box, which is
what the user wants on a locked screenshot.

The lock is a guard against accidents and not a permission: the browser checks it, the server does
not, and anyone in the room can unlock.

## Keys

Page Up and Page Down as in Miro. The brackets of Figma and Excalidraw need AltGr on a German
keyboard, where Ctrl+] cannot be typed.
