# What malzeit is for

malzeit is a whiteboard with an endless canvas that runs in the browser. It is made for one
situation: you are in a Teams call, you want to draw something to explain an idea, and today
you open MS Paint because it is quick. Paint is quick, but it is ugly, nothing in it can be
edited once drawn, and nobody else can draw in it. Afterwards your colleagues have questions,
and they cannot point at your drawing or add to it.

malzeit should open as quickly as Paint and put a pen in your hand at once. When colleagues
have questions, they draw on the same board, and everyone sees where the others point. At the
end you save the board to continue later, or export it as a picture.

The name puns on the German *malen* (to draw) and *Zeit* (time), and sounds like *Mahlzeit*.

## Who uses it

Software engineers in calls with colleagues of the same company, usually of the same team.
There are no external guests. About 95% of the drawing is done with a mouse. On a phone or a tablet
people open a shared board to look at it, and malzeit only shows it there (ADR-6J0Z7ER7).

## What it has to get past

- **Nothing to install.** Standalone apps are hard to get onto work machines. malzeit is a zip
  from GitHub with a start script and a Python server that needs nothing beyond the standard
  library (ADR-6HK9Y1XX). Python 3.9 is the oldest version it runs on; CI tests the server on
  3.9 and on the newest release.
- **No online services.** Public whiteboards are not allowed at work for security reasons.
  malzeit runs on your own machine or on a server at work and contacts nothing outside,
  unless whoever starts it turns on short links for a demo (ADR-6J5CE00M).
  Both are supported from the same zip: a laptop for one call, or a server that stays up and
  that a team shares (ADR-6J5CE07S).

## What it is like

A sketching tool first, with whiteboard objects and collaboration on top. Miro is a whiteboard
where drawing is an afterthought; malzeit turns that round. Drawing comes first: the pen is
ready when the page opens, lines are smoothed, and there are proper tools for the things
sketches are made of: lines, rectangles, ellipses, arrows and text. Sticky notes and Mermaid
diagrams (flowcharts, mind maps) are there when you need them. The canvas is plain light grey.

Everything on the board is an object that stays editable (ADR-6J5CE0DS). Shape
recognition can turn rough strokes into clean shapes: live while drawing if you switch it on,
or afterwards on a selection. Screenshots and other pictures can be pasted or dropped onto the
board to draw on; they are the one kind of object made of pixels, and each picture is kept
once however often it appears (ADR-6J5CE0H3).

malzeit is for sketches and quick ideas. It is not meant to replace Miro or Figma: designers
keep their tools, and a large formal meeting is better served by Miro. It should still never
feel boxed in, so a board can grow well past one screen (ADR-6HPH4XF4).

To share a board, you open a room and send its link; whoever opens it types a screen name and
joins, without an account (ADR-6HK9Y3J5). Everyone in the room draws at the same time, and
everyone's pointer shows on the others' boards like a laser pointer; anyone can follow another
person's view (ADR-6HM0645P). The room lives in the server's memory: it ends when the server
stops, or a day after everyone has left it, and each browser keeps a copy that can be shared
again as a new room (ADR-6J5CE07S).

## How large a board gets

Most boards are small. About half are one screen of quick sketching that is never saved, a
quarter are one screen that is saved, and about 15% spread over three by three screens for
something more complex.

"Big" has a number, taken from the largest of these: nine 4K screens full of handwriting,
about 4,000 objects and 700,000 pen points. malzeit is measured against that size; larger
boards work and get slower. The record has the measurements, what is built for it now and what
waits until a benchmark or a real board shows the need (ADR-6HPH4XF4).

## First version

The scope discussed at the kickoff. It is done: version 0.2.0 has all of it, specified in
`openspec/specs/`.

| Area | First version |
|---|---|
| Drawing | Smoothed pen, line, rectangle, ellipse, arrow whose ends stick to shapes, text, an eraser that removes whole objects, colours, line widths |
| Editing | Select, lasso, move, delete, undo and redo, copy and paste |
| Whiteboard | Sticky notes, Mermaid blocks whose source can be edited again |
| Recognition | Live recognition that can be switched on and off, and "tidy up" on a selection |
| Canvas | Endless, pan and zoom, plain; light grey from 0.6.0 |
| Collaboration | Room link with a UUID, screen name, everyone drawing at once, pointers, following a person's view |
| Files | Save and open `.malzeit` files, export as PNG and SVG |
| Delivery | Zip from GitHub, start script, Python 3.9 or later with its standard library only, nothing loaded from outside |

## Second version

What the first version lacks for sketching in a call, compared with Miro, Figma and Excalidraw.
`docs/missing-features.md` has the comparison and the reasons. Each row becomes an OpenSpec
change, in this order, because each builds on the ones before:

| Area | Second version |
|---|---|
| Highlighter | Marks text and pictures as ink on paper does, so that dark text stays readable. Built in 0.14.0 (ADR-6J3XA533) |
| Laser pointer | Circles or underlines something while one explains it, seen by everyone in the room, with a trail that fades by itself and is never on the board. Built in 0.14.0 (ADR-6J41JTXY) |
| Shapes | More shapes (diamond, cylinder, cloud, rounded box), fill, dashed and dotted outlines, text inside shapes. Built; from 0.10.0 a shape can have a meaning, such as step, decision or system, with a help dialog and a legend for exported pictures, and from 0.11.0 there are eight further flowchart shapes, such as hexagon and parallelogram, and from 0.13.0 polygons with corners of one's own (ADR-6J5CE14V), from 0.14.0 shapes without an outline, arcs, rings and pie pieces (ADR-6J3Y3344), gradients as a fill (ADR-6J4WBMCP), shadows (ADR-6J5JK3YK), polygons whose outline curves through smooth corners (ADR-6J4ZK2WZ), and what is built from several objects can be scaled as one picture (ADR-6J4X1K7F) |
| Connectors | Line and arrow become one connector: an optional head at either end in eight shapes, solid, dashed or dotted, straight, as an elbow or curved. Built; in 0.3.1 straight and curved connectors run through any number of control points, and dragging a stuck connector reshapes it instead of tearing it off; from 0.3.2 every segment of an elbow can be moved, so that it goes round things; from 0.13.1 an elbow goes round the two objects it connects by itself (ADR-6J2TJB5P); from 0.9.0 a connector carries a text on its line and one at each end, and seven words such as "calls" and "reads" are offered for a new arrow, so that it says what it means (ADR-6J5CE17W); connect dots around the selected shape or note add the next one with its arrow in one click or drag, and ends snap to the middles of an object's sides (ADR-6HXW913W) and to its centre (ADR-6HY9VH73); from 0.13.0 an end dropped with Ctrl is drawn to its place inside the object, such as a button in a screenshot (ADR-6J0Y2S6V) |
| Arranging | Group, lock, bring to front or back. Built |
| Layout | Align, distribute, snap, grid. Built |
| Frames | Named areas that hold the objects inside them, other frames as well, each with layout grids of its own: squares, columns and rows. Built |

After it come shape libraries, one mechanism for wireframe pieces, BPMN and architecture shapes;
and formatted text with Markdown and links, which has begun with Markdown and links in sticky notes, shapes, texts and on connectors.
Search is built: from 0.14.0 Ctrl+F finds the text on the board.

UI design in malzeit means drawing mockups of screens. Most of them will be wireframes. The upper limit is a screen that
looks like a finished product, measured by the interface of the Waldorf Lector 2 vocoder plug-in: knobs with value
rings, raised panels, sunken lists and displays, meters and curves. malzeit offers as much of that as possible without
making anybody deal with the more complicated parts (ADR-6J3TZBBB); `docs/ui-philosophy.md` has the rules for the
controls, and `docs/missing-features.md` says what is planned for it. Clickable prototypes and hand-off to developers are
left to tools such as Figma. Whether malzeit gets components and auto layout is open (issue #99).

Explaining and structuring software goes further than a sketch in a call. Architecture that is drawn with care and kept is
not the main purpose of malzeit, but it should be possible, and as quick and pleasant as everything else. Who does not need
it never has to deal with it (ADR-6J6642C7). Diagrams of real systems come from a coding agent that reads the source, not
from importers in malzeit. Boards are kept outside malzeit, for example in a Git repository.

From 0.11.0 a coding agent such as Claude Code can join a room and draw with the people there. It comes
from outside, through a command-line tool; malzeit itself holds no AI (ADR-6HYG7N48). From 0.12.0 it also sees the board, as a picture that an
open tab in the room draws for it (ADR-6HZYZN9P). From 0.14.0 it can ask what its user has selected, so that "this note" is
enough (ADR-6J3ZCCPQ). From 0.17.0 it can point at what it talks about (ADR-6JDZVTSS).

## Open questions

- Can colleagues reach a server running on a laptop at all? Company firewalls and VPNs often
  block connections between client machines. The test: start malzeit and ask a colleague to
  open one of the addresses it prints. On Windows, start it with `malzeit.cmd`, not inside
  WSL: in WSL's default network mode the server prints the WSL machine's internal address,
  which other machines cannot reach. If the test fails, malzeit has to run on a server at
  work.
- Ideas raised but not decided: image exports that carry the board's JSON so they can be
  opened again; saving to the board's file automatically, which only Chrome and Edge can do,
  and only at `localhost`.
