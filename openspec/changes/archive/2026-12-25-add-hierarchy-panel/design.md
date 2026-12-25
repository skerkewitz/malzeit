# Design

## Context

A prototype is on the branch `hierarchy-prototype`: `boardTree.ts`, `HierarchyPanel.svelte`, a test that makes random moves on random boards, and browser tests. An object belongs to the frame its middle is in, and that is decided
again each time it is moved. Frames that nobody has ordered lie on the floor, below everything beside them (ADR-6J0YKWCT).

## Goals / Non-Goals

**Goals:** a drop lands exactly where the tree showed it, and the tree never says something else than the board.

**Non-Goals:** a second way to store what belongs to what. Keyboard control of the tree, renaming, locking and hiding in it.

## Decisions

**The tree is derived, never kept.** `treeOf` builds it from the objects, their `frame` and `groups` and the drawing order (ADR-6HRMMRE9), after each change while the panel is open. While it is closed it costs nothing.

**A drop into another frame moves the object** (a new record). Alternative: change only the frame and leave the object where it is. The next move on the board would then take it out again, or the rule of the middle would have to go, and nobody could see on the
board any more what a frame holds.

**The place is searched for in steps**, the nearest first, among places where the object's middle makes it belong to the frame, so not over an inner frame. Without a free one the nearest that belongs is taken.

**What a drop changes is one operation of the engine** (`moveInTree`), which gives the operation or the reason why not. The panel asks the same function while dragging, so the words at the pointer cannot differ from the drop. The engine does not run `joins` on what the drop
moved, because that would give it another place in the drawing order; it does on what followed, such as connectors.

**Frames leave the floor only when the order asks for it.** When an object goes behind a frame on the floor that is in front of another, the front frame gets `layer`, as Bring forward does. Alternative: refuse such places. The tree would then show gaps that cannot be used.

**Loose objects are one row.** Frames on the floor come last in the order, below all loose objects. Alternative: frames first. The list would then not be the drawing order, and a drop between rows would have no clear meaning.

**Rows have one height, and only those in sight are made**, so that a board of thousands of objects scrolls well. The rows that stay at the top are drawn a second time and hidden from screen readers, which have the tree itself.

**The panel remembers what it has shown** as the selection together with the frames and groups around it. With the selection alone it missed a change of frame, a bug that the prototype had.

## Risks / Trade-offs

- [An object jumps on the board after a drop] → It is selected and brought into view, and one undo takes it back.
- [Putting something between two frames can bring one in front of what covered it] → That is what the order asks for, and it is one undo.
- [Changing only the order can put a frame over an object beside it, which joins that frame when it is moved next] → Bring to front does the same today.
- [Building the tree on every change of a very large board] → Measured on the 4,000 objects of the benchmark; if it shows, it waits for the next frame.
