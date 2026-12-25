# malzeit

An endless-canvas whiteboard that runs in the browser, for sketching during calls at work.
Draw lines, shapes, arrows and text, add sticky notes and Mermaid diagrams, and share the
board with colleagues so that everyone draws on it at the same time. It runs on your own machine, or on a
server your team shares, with nothing but Python 3 and contacts no service outside, unless you turn on
[short links](#short-links-for-a-demo).

**State:** prototype. You can draw with a pen, mark text and pictures with a highlighter, point things out with a laser pointer, draw lines, arrows, text and six plain shapes (rectangle,
ellipse, diamond, rounded box, cylinder, cloud), eight further flowchart shapes such as hexagon, parallelogram and
trapezoid, seven shapes that say what they stand for (start / end, step,
decision, person, system, data store, document), polygons with sharp and smooth corners you click, arcs, rings and pie pieces, fills that go from one colour to another, shadows that make a shape look raised or sunken, squares and circles that keep their proportions,
with a fill, a dashed or dotted outline or none, rounded corners of any radius on rectangles, and text inside,
let malzeit turn rough pen strokes into clean shapes, place sticky notes and Mermaid diagrams, paste and drop screenshots and other pictures, connect them with lines and arrows that run straight, as an elbow or curved, with nine kinds of head and a solid, dashed or dotted line, with round or flat ends, bend them through as many control points as needed and write on them, select, move, resize, copy
and paste, erase, undo, pan and zoom, save the board to a file and export it as PNG or SVG, and
share it in a room where everyone draws at once and sees the others' pointers. `docs/vision.md` describes what malzeit is for, what the first version
contains and what the second will add, `docs/ui-philosophy.md` how its controls are arranged.

## Run it

You need Python 3.9 or later to run malzeit, and nothing else. Download
`malzeit-<version>.zip` from the
[releases](https://github.com/skerkewitz/malzeit/releases), unzip it, and start the server:

```bash
./malzeit.sh            # Windows: malzeit.cmd
```

From a checkout of the repository, build first; that also needs Node.js 22.12 or later:

```bash
./build.sh              # Windows: build.cmd
./malzeit.sh
```

`build.sh` installs the browser app's packages, builds it into `web/dist`, and packs the
release zip into `release/`.

The server prints the address to open on your machine and the addresses colleagues on the
same network can open. Anyone on that network can open them, a hotel's or a café's Wi-Fi
included; they can make rooms of their own, but join yours only with its link. The server says
so at start, unless it listens only on this machine. Options: `--port 9000` for another port, `--host 127.0.0.1` to allow
only your own machine, `--allow-host <name>` for a name the server should answer to;
`--allow-short-links --unsafe` for [short links in a demo](#short-links-for-a-demo);
`./malzeit.sh --help` lists them all. "Run it as a shared server"
below is for a server that stays up and that a team shares.

Of several addresses for colleagues the first is that of the default route, and mostly the one to send. On Linux
and macOS the server lists one for each network the machine is connected to, a VPN included, and also those of
containers and virtual machines, which no colleague reaches. On Windows it lists what the system gives for the
machine's name, and an address can be missing. `--host` with that address, such as `--host 10.8.0.5`, makes the
server listen there alone and print it
([ADR-6J3BVZ3D](docs/adr/6J3BVZ3D-the-server-prints-one-address-per-network.md)).

How to use it: pick a tool in the toolbar at the top, or with the key its button shows, and
drag with the left mouse button. After one object, malzeit goes back to Select with the
new object selected; the pen, the highlighter, the eraser and the laser pointer stay active. The tool selection lock at the start of the toolbar, or `Q`, keeps every
tool active until you pick another, for several objects in a row; the browser remembers it. While the pen, the highlighter, the
shape tool or the connector tool is active, the tool option bar below the toolbar shows its choices: six
colours and a button for all others, the width and the recognition switch for the pen, the highlighter's own colours and width, the shapes, with a meaning and plain, and Line, Arrow
and the three routes for connectors, with the tool selection lock on also seven words to put on the arrow just drawn. The menu at the
top left opens, saves and exports boards, finds text on the board, inserts a legend, explains what shapes mean, lists the keyboard shortcuts, starts a new one, switches the key hints and shows malzeit's version, next to the board's name; zoom,
the overview map, undo and the switches for grid and snapping are at the bottom left, beside the button for Zen Mode, and the inspector on the right shows everything about the
selection.

While you draw, move or resize something, the hint bar at the bottom centre names the keys that change it, such as Shift for an
arrow in steps of 45°, and highlights the one you hold. It shows only keys that do something at that moment, and none with touch.
Escape gives up any drag while the button is still down: the board, the selection and the view are as before, what the eraser took
comes back, and a pen stroke is dropped ([ADR-6J3F77ZY](docs/adr/6J3F77ZY-escape-gives-up-every-drag-and-everything-it.md)).
Key hints in the menu at the top left switches it off, and the browser remembers it; cropping shows its keys in any case.

Lost? Press Escape until you are back. Each press ends one thing, such as a menu, Zen Mode, the selection or the tool, and in the end the board is there with
Select active and nothing selected. In a room the last press stops following a person. Nothing finished is changed or lost, and the tool selection lock stays on
([ADR-6J3VB48W](docs/adr/6J3VB48W-escape-is-always-safe-and-pressed-often-enough.md)).

`?` or Keyboard shortcuts in the menu shows all keys and what they do, also those for writing, mind maps and the Mermaid source.

To show a board in a call, press `Z` or click the button at the far bottom left. Zen Mode hides all controls and leaves only the board, over
the whole window: any drag pans, the wheel zooms, `1` shows the whole board, Ctrl+click opens a link, and nothing you do changes the board. Escape, `Z` or the faint button at
the bottom left brings the controls back. In a room only your own page changes, and the others go on drawing.
`K` lets you point there with the laser pointer, and `K` again or Escape goes back to moving the board. Zen Mode is not full screen, which is the browser's F11.

| Key | Tool | What a drag does |
|---|---|---|
| `V` | Select | On an object: moves it, or the whole selection. On empty space: selects what lies inside the box; with Alt held, inside a lasso |
| `S` | Lasso | Selects what lies inside the loop you draw |
| `P` | Pen | Draws a freehand stroke; a click draws a dot |
| `H` | Highlighter | Draws a broad mark that mixes with what is below it as ink does: dark text stays readable, white takes the colour, and on a dark fill it is hardly seen. With Shift it is straight, in steps of 45°. Its colour and width are kept apart from the pen's, and it never becomes a shape ([ADR-6J3XA533](docs/adr/6J3XA533-the-highlighter-s-strokes-are-pen-strokes-with-a.md)) |
| `L` | Connector, Line | Draws a connector without heads; with Shift in steps of 45°. An end drawn on a shape, note, text, image or diagram sticks to it, and one drawn to the edge or the name of a frame to the frame; what an end will stick to is highlighted, for the start already before you press. Line or Arrow and the route are in the tool option bar; heads and line style are in the inspector and the quick bar. Choosing Line or Arrow sets the heads again |
| `R` | Shape | Draws the chosen shape in the box from corner to corner; with Shift in a square box. The tool option bar chooses a shape by its meaning, such as Step or Decision, one of six plain shapes, Square or Circle, which draw equal sides without Shift, one of eight further shapes for flowcharts, Polygon, whose corners you click one by one, or Arc; `R` keeps the last one |
| `O` | Shape | Chooses the ellipse and draws it as `R` does; with Shift a circle |
| `A` | Connector, Arrow | Draws a connector with an open arrow at its end; with Shift in steps of 45°. Its ends stick as a line's do. Word in the quick bar puts a word on it, such as "calls" or "reads", and Enter opens it for a word of your own. With the tool selection lock on, the words for an arrow between two objects are in the tool option bar. An arrow starts at whoever acts: "Service reads Database" points to the database |
| `T` | Text | A click opens a field to write in, a click on a text changes it. Enter starts a new line; Escape or a click elsewhere finishes |
| `N` | Note | A click places a sticky note and opens it for writing, a click on a note changes it. The text shrinks to fit the note. New notes read Markdown: while writing, Ctrl+B and Ctrl+I mark the selection bold or italic, and Enter in a list starts the next item |
| `E` | Eraser | Removes the topmost object under the pointer: a note, image or diagram anywhere, a filled shape anywhere inside it, a shape without a fill only at its outline, or at its text when it has no outline. What a click would remove is faint while the pointer is on it. A drag leaves what was covered at a place when it began |
| `K` | Laser pointer | Draws a trail to circle or underline something while you explain it. It fades by itself, about a second after you let go, and is never on the board: not saved, exported or undone. In a room everyone sees it in your colour; alone it is red ([ADR-6J41JTXY](docs/adr/6J41JTXY-the-laser-pointer-s-trail-is-presence-and-never-on.md)) |

The switch at the end of the toolbar, also in the pen's tool option bar, turns shape recognition on and off; the browser remembers it. While
it is on, a pen stroke that looks like a line, an arrow, a rectangle or an ellipse becomes that
shape when you let go of the button, in the stroke's colour and width. A rectangle or ellipse
fills the box the stroke spans. A stroke of a few straight runs, such as an L, a zigzag or a box
drawn tilted or left open, becomes one line with a control point at each corner. Draw an arrow in
one stroke (the line, then the two sides of the head), or draw a line and then its head as
your next stroke. A line or arrow made this way sticks to what its ends are on. Handwriting
stays as drawn, and a stroke smaller than 24 pixels never becomes a shape. Ctrl+Z gives back the stroke as
you drew it. With pen strokes selected, Tidy up in the inspector turns those that look like
shapes into shapes, as one change, whether recognition is on or not.

To write in a shape, double-click it with Select, or select it and press Enter. The text sits
in the middle of the shape in its outline colour, until you give it one of its own with Text colour in the
inspector or the quick bar, such as white on a dark fill. In the inspector it can shrink to fit (the
default), make the shape grow downwards, or run out of the shape. Its text is centred,
or aligned left when the inspector says so. The inspector and the quick
bar also change a selected shape's kind and fill; the inspector its outline style and text size. The outline style None is there while the shape has a fill or a text.
Seven shapes have a meaning. Start / end, Step and Decision say what happens; Person, System, Data store and
Document say what exists. The meaning is saved with the shape and shown when it is selected. Picking a
plain shape, or other corners, takes it away, as the tooltip of the corners says. A shape needs no meaning: `R` starts with the plain rectangle.
What shapes mean, in the menu at the top left, explains each of them and the words for arrows with an example.
Insert legend puts a legend of those used on the board below the drawing, for whoever gets the exported
picture. It is made once: after using another meaning, delete it and insert it again.

To draw any other form, choose Polygon under "More shapes" and click where its corners go. A click on
the first corner, a double-click or Enter closes it. Backspace takes back the last corner, Escape gives the drawing up, and
Shift keeps a side in steps of 45°. With Alt a click sets a smooth corner, which the outline curves through: for waves, drops and
the area under a curve. A selected polygon has a handle on each corner to drag it and a small one in the middle of
each side to add another; a double-click on a corner removes it, and Alt+click makes it smooth or sharp. The inspector
does that for all corners. Its text goes where there is the most room between
the sides. Polygon also turns a selected shape into one, so that you can move its corners.

Arc, also under "More shapes", draws the line around a knob or a gauge. A selected arc has a handle at its start and one at its end;
Shift moves them in steps of 15°. The inspector takes the exact angles, which count from the top, clockwise, and the same angle twice
makes a full ring. With a fill an arc is a pie piece, and with a hole, in the inspector too, a ring segment. Its text stands in the middle
of the whole ellipse. An arc without a fill, and a line or an arrow where it has no head, can end round or flat: Ends in the inspector.

Shadow in the inspector makes shapes and images look raised above the board, as a button, or sunken into it, as a display. Custom
starts from the look it was picked from and shows how far the shadow lies to the right and down, its blur, its colour with an
opacity, and whether it lies outside or inside. The light comes from above and stays there when the shape is turned. A shape
without a fill keeps its setting but shows no shadow.

The fill of a shape can be a gradient, which gives a panel, a button or the cap of a knob its light. Pick Linear or Radial under Fill in the inspector, then
the second colour; the button beside it swaps the two. The selected shape then shows the line of its gradient. Drag its ends on the board to
set the direction and the length, or the centre and the reach: they snap to the edges and middles of the shape, with Shift to steps of 15° and with
Ctrl to nothing. The inspector takes the same as numbers. The fill in the quick bar is the first colour, and No fill takes the gradient away.

A rounded box is a rectangle that starts with a corner radius of 16. The radius of selected
rectangles is in the quick bar as None, Small, Large and Pill, and in the inspector as one number
for all corners, with a button that opens a field for each corner; it stays the same when the
rectangle is resized.

A line or arrow carries up to three texts: one on the line and one at each end, such as "1" and "n"
in a data model. With Select, double-click it in the middle or near an end, or double-click a text
to change it; Enter opens the text on the line, and More (⋮) has an entry for each. The text on the
line sits in a gap of the line, or beside a line too short for one, and can be dragged along it;
near the middle it snaps there unless Ctrl is held. The texts at the ends place themselves beside
the line. All three share the line's colour, a text size and the Markdown switch in the inspector.

Every board is saved in the newest file format, so an older malzeit may refuse a board a newer one saved:
0.12.0 and older do not open boards of 0.13.0. A newer malzeit opens the boards of every older one.

With the Select tool, Enter opens the selected object as a double-click does: the text of a note, text, shape or connector, the
name of a frame, the source of a diagram, a mind map, or the cropping of an image. After Escape the object is selected, so
that Delete or a new colour goes to it. A click elsewhere ends writing too and selects what it hits, or nothing.

With the Select tool, a click selects an object and a click with Shift adds it to the
selection or takes it out. Drag a corner handle to resize the selection (Shift keeps the
proportions; a text or diagram always keeps them, and so does a shape, image or note with the lock beside W and H
closed in the inspector; Alt scales it as a picture, see below), or the handle at an end of a single selected line or
arrow to move that end; on an arrow connected to the middle of a shape, take it by its head. A click on a
connected arrow selects it, and only then does a drag of its line bend it. The mouse pointer shows what a drag would do. Dragging the small handle in the middle of a segment of a selected line or
arrow adds a control point there; drag a point to move it, double-click it to remove it. Every
segment of an elbow has a handle that moves it across; moving the first or last one adds segments,
so that an elbow can go round something (it goes round the two objects it connects by itself), and lining a segment up with the next parallel one joins
them. Ctrl+A selects everything that is not locked. Select connected, in the inspector and in More, adds everything
that lines and arrows connect to the selection, so a click on one box and this command select a whole diagram, also
when another one lies close to it. Only ends that stick to an object count. Locked objects stay out, and of
a frame that an arrow sticks to only the frame is taken, not what is in it. Escape selects nothing, and Delete or
Backspace removes the selection. A double-click opens a text, a note or a text of a line or arrow for writing, or the
source editor of a diagram; on a mind map it opens the mind map editor. Ctrl+C,
Ctrl+X and Ctrl+V copy, cut and paste through the system clipboard, also between tabs and
from the Windows clipboard history (Windows+V); a paste is centred under the pointer, and text
from another program becomes a text, or a diagram if Mermaid reads it as one. Ctrl+D
duplicates the selection: the copies go 40 units to the right of it and are selected, so
pressing it again makes a row, and the clipboard keeps what it had. Ctrl+Shift+C copies the style
of the selection, its colours, width, line style, heads and so on, and Ctrl+Shift+V gives other objects as much
of it as they can take, also of another type; Ctrl+Shift+Alt+V first lists what would change, so that
you can leave parts out. The stuck end of a line or arrow follows its object when
that is moved or resized, and lets go when the end is dragged off it or the line is moved with
other objects but without it. Dragging a stuck line or arrow on its own bends it instead of
moving it, so a slip of the mouse never tears it off.

The arrow keys move the selected objects by one unit, with Shift by ten, without snapping. Presses that follow each other are one change for Ctrl+Z. A stuck line or
arrow on its own stays, and so do locked objects.

Resizing keeps line widths, corners and the text sizes in shapes, as a diagram needs it. To make something built from many objects, such
as a knob, larger or smaller as a whole, scale it: hold Alt while you drag a corner handle, or choose Scale… in More and type a percentage, which
the board shows before you press Enter. All of its lengths change by the same factor, in a frame also what it holds and its grids. A line width or text size stops at
the smallest or largest it can be, so scaling down and up again in two steps can leave it at another value
([ADR-6J4X1K7F](docs/adr/6J4X1K7F-scaling-is-a-resize-that-also-changes-every-length.md)). Where the desktop keeps Alt with a drag for itself, as some on Linux do, use Scale….

The inspector shows the position and size of the selection as X, Y, W and H, and takes typed values: a new size keeps the top left
corner in place, and with the lock on, W and H keep their ratio. X and Y count from the board's origin, or, with a light blue tint, from the
corner of the frame that the selection is in. For one text, W is the width at which its lines wrap, and H scales it.

Images, shapes and texts can be rotated: drag the round handle above one, with Shift in steps of 15°, or press Shift+R and Shift+L, Rotate right and
Rotate left in More, for 90°. The inspector shows its angle and takes an exact one. Several of them turn as a whole, and
pen strokes, lines and arrows selected with them turn along; notes, diagrams and frames stay upright, so with one of these in the selection there is nothing to rotate.
At an angle an object is resized along its own sides, and W and H are the lengths of these. The angles of an arc count from its own top. What sticks to it stays in its place on it.
The text in a shape turns with it. While you write in a text or a shape at an angle, the words are upright, and they turn back afterwards. A label that runs
upwards gets longer upwards, so it stays beside its table.

A text is as wide as its longest line until it gets a width: drag the left or right side of a single
selected text, or type the width in the inspector. Its lines then wrap there, at the same text size,
and the text grows downwards. A double-click on the side, or the button beside Width in the
inspector, takes the width away again.

Ctrl+G groups the selected objects and Ctrl+Shift+G takes a group apart; a group can hold groups.
Frames cannot be in a group: Ctrl+G leaves them out and says so.
A click picks the whole group, a double-click goes into it to one of its objects, and Escape goes
back out. Page Up brings the selection to the front and Page Down sends it to the back; with Shift
it goes one step, past the next object it overlaps. Ctrl+Shift+L locks the selection: it can then
not be moved, changed, erased or deleted, and a drag that starts on it draws a selection box, so
one can work on top of a pasted screenshot. A click still selects a locked object, alone, to unlock
it with the same key or with Unlock. A group is locked as a whole, so with one of its objects picked the
command is called Lock group. In a room everyone can unlock.

What you move, resize or draw as a shape snaps to the edges and middles of the objects in view, and
thin lines show what is in line. A pen stroke counts as the box around it, and small ones, such as
handwriting, attract nothing. What you move near others in a row or column also snaps to where the gaps are equal: after the
last, before the first or in the middle between two. Short lines show the equal gaps with their length. Hold Ctrl to place it freely, or switch snapping off at the bottom
left; the browser remembers that switch. A new board shows a grid to snap to; `G` or the grid button
switches it off and on, and the menu beside it has small, medium and large squares. The grid belongs to the board: it is the same for
everyone in a room and is saved in the file. With several objects or groups selected,
Align in the quick bar and in the inspector lines them up: Alt+A, H and D for left, centre and right,
Alt+W, V and S for top, middle and bottom. With three or more, Alt+Shift+H and Alt+Shift+V make the
gaps between them equal. With "Keep first in place" switched on there, the object you clicked first
stays where it is, marked by a thicker frame, and the ones you add with Shift+click come to it. Arrows that stick to something follow.

`F` draws a frame: a named area that takes in what lies in it, highlighted while you draw or resize the frame. What is put down
with its middle in a frame belongs to it and goes along when the frame is moved, copied, exported or
deleted; Delete says so in its name. Pick a frame by its title or its edge; inside it you work as on the empty board. A
double-click on the title or Enter renames it. Remove frame in More, or Ctrl+Shift+G, takes away the
frame and leaves what was in it. A frame can be in a larger frame, and all of this works through
every level. The board does not draw the title of such an inner frame; its name is in the inspector. A new
frame lies below everything beside it. Bring to front and the other steps of the drawing order move it
with all it holds, and an object sent to the back lies behind the frames. Each frame has layout grids of its own, as in Figma: squares,
columns and rows, each with its own colour and opacity, which can be hidden. Grids in the frame's quick bar, or
the inspector, adds and changes them. Inside the frame they replace the board's grid, and what is
moved, resized or drawn there snaps to the edges of the columns and rows. What you move, and the loose
end of a connector, also snaps to their middles, so that rows work as lanes. A frame in a frame snaps to
the outer one's grids too, and a new one starts with its squares.

With a drawing tool active, the inspector shows six colours, a button for all others and the width for what you draw next.
With objects selected it shows theirs, and picking one changes them and what you draw next.

The button after the six colours opens a palette of 18, the colours you used last (they stay in your
browser) and Custom…, a picker for any colour: a wheel, sliders for the brightness and the opacity,
and fields for hex, RGB and HSL. The hex field also takes `#rgb` and `rgb(…)`, and a button copies its
value. The loupe beside it takes a colour from the board, also from a screenshot pasted there: it shows the pixels under the
mouse enlarged, a click takes the one in the middle, and the wheel still zooms. The board shows each colour while you try it. Closing the picker, with Escape or a press
elsewhere, makes the last one a single change; Ctrl+Z before that takes it back. Lines, fills,
notes, a mind map's colours and a frame's grids all use this picker.

To show something pale, such as a part of a user interface that is switched off, set its Opacity below the position and size in the
inspector, with the slider or as a number. An object fades as one picture, so its fill does not show through its
outline or its text, and so does a whole group. Inside a group the row sets the opacity of the object alone. Frames have none.

Each board has a palette of its own, saved in its file and the same for everyone in the room. "+" at the
bottom of the picker adds the colour, with a name if you type one. Edit palette… renames colours and takes
them out, malzeit's own as well; one button brings those back. Colours you add take the places of the ones
you take out in the inspector's rows too. What is drawn already keeps its colour, and each change of the palette can be undone.

Text has one of four fonts, which malzeit brings along: Sans, Serif, Mono and Handwritten. New text is in Sans, or in
the font you picked last. The inspector has them for texts, notes, shapes and connectors, and the quick bar for
texts. Point at one and the selected objects show in it, only for you, until you pick it. Everyone sees the same lines, whatever
fonts their computer has. Objects from before malzeit had fonts stay in the system's font, so their lines do not change, until you pick
one. An exported SVG holds the fonts its text needs.

Texts and the text in shapes have a weight, Regular, Medium or Semibold, and a letter spacing from -5% to 50% of the text
size, as titles in capitals often have. Both are in the inspector below the font, and new texts and shapes take over your last
pick. Bold words and headings stay bold, and code is never spaced. Neither is Arabic nor another script that joins its
letters, and a browser that cannot space letters on a canvas, such as Safari before 18.4, shows all text without it.

On a dark note the text is white. Boards
saved by this version open in malzeit 0.13.0 or later; older versions say that the file is too new.

The
width is a track of ten stops from 1 to 24, with the exact width beside it: click or drag to a
stop, hold Shift for any width in steps of 0.1, or turn the wheel over it, or type a width from 0.5
to 50. One drag is one change. Text has a size of its own: 16, 24, 36, 64 or 96, or any from 4 to 400 typed into
the field beside them. The last size picked for a text, for a shape and for a line or arrow is each kept for the next
one of its kind. While the note tool is active,
or only notes are selected, six note colours show instead (yellow, orange, pink, purple, blue,
green), again with a button for all others; picking one while a note is open recolours that note. Below them, Markdown and Plain
say whether a note reads its text as Markdown: bold, italic, strikethrough, inline code,
headings, bullet and numbered lists, checklists (`- [ ]` and `- [x]`), code blocks, tables and links, aligned left.
Lines between two lines of three backticks are a code block: monospaced, with their spaces, and with no
Markdown read in them. A language after the first backticks, as in ` ```java `, gives the code
colours: `gosu`, `java`, `sql`, `json`, `js` and `ts` are known. The name itself is not shown. In a
block Enter keeps the indent, and Tab and Shift+Tab change it. Long lines of code wrap; with Cut off
in the inspector they end at the edge.
A table is written as on GitHub, with pipes between the cells and a line of hyphens below the header, where
colons align a column (`:--`, `:-:`, `--:`). Its columns follow their content and wrap where there is no room.
A link is `[text](address)` or a web address written out (`https://…` or `www.…`); only `http`,
`https` and `mailto` addresses become links, underlined, and Ctrl+click (Command+click on macOS)
opens one in a new tab. An SVG export keeps them clickable. The same click on a box of a
checklist ticks or unticks it; Ctrl+Z takes back only that box, also when a colleague has
ticked another one since. New
notes have Markdown on; Plain shows the text as typed, centred, as notes of older boards do. An
open note shows its source; in a Markdown note Ctrl+B and Ctrl+I put the marks for bold and
italic around the selection or take them away, and Enter in a list item starts the next one (an
empty item ends the list), each one step of the field's Ctrl+Z. Shapes, texts, lines and arrows read
Markdown in the same way, links and checklists included, with a switch of their own: new ones have it on, those of older boards show their text as
typed, and a heading in a text is larger than the text's size. Diagrams and images keep their
look whatever you pick. Ctrl+Z undoes the last change and Ctrl+Y or Ctrl+Shift+Z redoes it
(Command on macOS), as do the buttons at the bottom left. One eraser drag is one change, and so
is one move or resize.

A selected shape or note has four blue connect dots around it, which draw the next one. Rest on a dot to
see what a click adds: an empty copy on that side, connected by an arrow and open for writing.
Drag from a dot to another object to connect the two, or to the empty board to choose what comes
at the end: the same again (Enter), a text, a note or a shape; Escape leaves the arrow as it is.
The dots stay while you write, so you can go on to the next shape without Escape. The arrow looks
like the last line or arrow you drew. While you drag an end near an object, the middles of its
sides and its centre show, and the end snaps to one that is close. An
arrow to the centre points at it from any direction and ends at the outline.

Hold Ctrl to put an end exactly where you drop it, also inside an object: so an arrow can point at one
button in a screenshot, and it stays there when the picture is moved or scaled. While you drag, the line shows
where it will stop, and a ring marks an end that goes to its place. In the inspector, At the edge and At its
place change it afterwards for each end that sticks.

A quick bar appears above the selection, or below it when there is no room above, with the
colours and the width (a text size and a font for texts) or the note colours, Details and Crop for an image, Edit source for a diagram (and Edit mind map before it for a mind map),
Align for several objects, Delete, and More (⋮). More lists every action on the selection with its key: Copy, Cut,
Duplicate, Copy style and, once a style is copied, the two ways to paste it; Edit text for a shape, note or text (and for each of the three texts of a line or arrow), Edit source for a diagram
(with Edit mind map or Convert to shapes where they apply) or Rename for a frame; Select connected, Group, Ungroup or Remove frame, Rotate right and Rotate left for images, shapes and texts, Scale…, the four steps in the
drawing order and Lock; Convert to Mermaid, Export… and Delete. For locked objects the bar holds only Unlock and More. It hides while you draw, move, write or pan. Details opens a popover beside the image,
never over it. Drag the bar by its grip to put it elsewhere; pin it, or a Details popover, to
keep it open for its own objects while you select others. A dashed line shows what it belongs
to. What you pick in a pinned bar also counts for the next object you draw. A pinned panel goes away when you unpin it (unpinning a bar closes its popovers too), pick a
tool other than Select or Lasso, or its objects are deleted.

`M` adds a Mermaid diagram under the pointer, a flowchart from "Start" to "End", and opens its
source editor. The Mermaid button after the tools shows the diagram types to start from in the tool option bar: flowchart,
mind map, sequence, state, class and entity relationship. The source editor opens beside the
diagram, or in the middle when there is no room beside it. Move it by its title bar and resize it at its bottom right corner. The
board stays usable meanwhile: the wheel zooms, the middle button pans, and the diagram can be moved.
Escape, Close, a click beside the diagram, another tool and most other actions, such as undo or saving,
close the editor and keep what you typed. Click a part of the diagram, such as a box or an arrow, to put the
cursor at its place in the source, or double-click it to open the editor there; Enter opens the editor of a selected diagram. The board redraws the diagram shortly after you stop typing. While the source
has an error, the board keeps the last drawing and the editor shows Mermaid's message with the
line. The editor numbers the lines, marks the one with the cursor and, in red, the one Mermaid's
message names, and colours keywords, names, texts, arrows and brackets, also in a diagram inside
another one. While you type, it suggests keywords, arrows and names used in the diagram, each with a
short explanation: the arrow keys choose, Tab or Enter takes one, Escape closes the list. Ctrl+Space or
Suggest shows everything that fits at the cursor, such as the brackets for the shapes of a flowchart's box, and
an empty source offers the diagram types with an example each.
Every diagram type Mermaid offers works, drawn in the system's font.
The inspector gives the selected diagrams one of three looks: Board, which new diagrams have, with
malzeit's colours; Mermaid, with those of Mermaid's website; and Plain, black on white. A diagram
from an older malzeit is Plain until you change it. To colour a single part, write a style line into
the source, such as `style A fill:#ffd8a8`; it wins over the look. Copy style takes the look along.
To arrange a flowchart by hand, choose Convert to shapes in the quick bar's More menu or in the
inspector: its boxes, arrows and subgraphs are added beside the diagram as shapes, connectors and
frames, with their texts and colours. The diagram stays, and a message says what could not be taken over.
The inspector shows the source of the one selected diagram, to edit in place, with a button
that opens the editor. The button in the inspector's header collapses it to a small bar at the
top right, and the browser remembers that. What you type into one of its fields goes to the object you typed it for, whatever you
click next. Enter takes it and gives the keys back to the board; Escape does so too, but drops a number. When a new source draws larger or smaller, the diagram keeps its top left
corner and the scale you resized it to. Inserting a diagram is one change, and so is one edit
of its source, from opening the editor to closing it. A copied diagram pastes into other
programs as its source. A diagram loads nothing from outside: an image in a label shows as
text, and links do nothing.

A flowchart drawn with shapes and connectors becomes a Mermaid diagram with Convert to Mermaid in the
quick bar's More menu, for a README, a wiki or a pull request. The diagram appears beside the shapes,
which stay as they are. Mermaid arranges it anew: boxes, arrows, texts and colours are the same, the
layout is not. Frames become subgraphs, one in another where a frame is in a frame, and a sticky note is a box when a connector sticks to it. A
shape or head Mermaid lacks, such as the cloud, becomes the nearest one. A notice says what was left
out, for instance connectors that do not join two boxes, or pen strokes.

A mind map is edited on the board, node by node, without touching its source: double-click it,
press Enter with it selected, or click Edit mind map in its quick bar. Its keys are also shown at the bottom while it is open:

| Key | In the mind map editor |
|---|---|
| Arrow keys | Select the nearest node in that direction |
| `Tab` | Adds a sub-node, as the plus button at the node does |
| `Enter` | Adds a sibling after the node; on the root a sub-node |
| Typing, `F2` | Replaces the node's name, or opens it as it is; a double-click on the node does too |
| `Delete` | Removes the node with all below it |
| `Alt+Up`, `Alt+Down` | Moves the node before or after its sibling |
| `Escape` | While naming, ends that and keeps the name; otherwise closes the editor. A name left empty brings the old one back, and takes a new node away |

In a name, `**bold**`, `*italic*` and `` `code` `` show formatted. The marks count at the edge of a
word, so `2*3*4` stays as it is; a backslash before a mark (`\*`) keeps it as a plain sign. Every
other sign shows as typed, also those of links, lists and strike-through, and so does code with
brackets, quotes, `<` or `>` in it.

Drag a node onto another to move it there. The quick bar holds the seven shapes a node can have.
Mermaid still draws the map and decides where the nodes go, so a main branch can change sides when
the map grows; the root stays where it is. What you do changes only the lines of the source it is
about, and comments and settings stay. The inspector colours a mind map by depth or by main branch, or in Plain not at all,
and lists the colours in use, to change one by one with the same palette and picker; they are kept in the diagram's source.

Ctrl+V with a picture on the clipboard, such as a screenshot, puts it on the board as an
image under the pointer, at the size it had on screen and at most four fifths of what the
canvas shows; picture files dropped on the page become images in a row from where they land. While you drag
files over the page, a line beside the pointer says what the drop will do.
malzeit stores each picture once, however many images show it: scaled to at most 4 million
pixels, as a PNG, or as a JPEG when the PNG is over 1 MB and the JPEG is smaller, and refused
above 4 MB. A pasted picture that says it has more than 100 million pixels is refused before
it is read, and a picture from a file, a room or the clipboard with more than 16 million is not
shown, since decoding one that large can crash the browser. An image moves and erases like a
note; a new image keeps its proportions when resized, and Keep proportions in the inspector lets
its box take any; arrows stick to it. Its mode says how
the picture sits in the box: Fill (new images) covers the box and cuts off what sticks out, Fit
shows all of the picture, and Crop keeps the picture where it was put, the box a window onto it.
Crop in the quick bar, a double-click or Enter opens cropping: the whole picture shows, dimmed outside
the box; drag it to move it, drag its corners to scale it, Reset in the quick bar fits it into the box again, and press Enter or click elsewhere to
end. The inspector and Details show the mode, its size, format and file size, and take a name and a
description. A picture given only as a web address is not loaded.

Ctrl+S or Save in the menu downloads the board as a `.malzeit` file
(Command+S on macOS), also while you write a text or note. A new board is named after the
date and time, such as `malzeit-2026-12-18-1430.malzeit`; an opened board keeps the name of
its file. Where the file goes is up to the browser. Ctrl+O or Open in the menu opens a
`.malzeit` file, and so does dropping one on the page. The opened board replaces the current
one and starts a new undo history; if the current board has unsaved changes, malzeit asks
first. The window title shows the board's name, with a bullet while it has unsaved changes.
Type a name into the field next to the menu to rename the board, which is not an undo step.
"New board" in the menu starts an empty board without a name and with a
new undo history, after asking when the board is not empty; what is not saved to a file is
gone then. A file holds the pictures of its images as base64, and the points of pen strokes as
compact text, rounded to a tenth of a canvas unit, so that even nine 4K screens full of
handwriting stay at about 2.5 MB. Every board is saved in the newest format; files of every older
malzeit still open, but an older malzeit does not open a file in a newer format than its own.

The browser also keeps the board you are working on: after a reload, or when you open the
same address again in the same browser, the board is back with its name and view, though
without its undo history. With malzeit open in several tabs, the tab that changed its board
last wins; saving or renaming the board in a tab that is behind leaves the newer one kept, with
its own name. The browser keeps only a few megabytes, and each Save is a new download (a second
one may arrive as `name (1).malzeit`), so save boards you want to keep to a file. Pictures go
into the browser's IndexedDB, which has more room, and those no kept board shows any more are
removed when malzeit starts.

Ctrl+Shift+E or Export in the menu exports the selected objects, or the whole board
when nothing is selected, as an image cropped to all that is drawn of them, text outside a
shape included, with a small margin. Pick a white or a
transparent background, then download a PNG, at two pixels per board unit, or an SVG, whose
texts stay text, the labels of diagrams included. The file takes the board's name, such as `architecture.png`. Copy image puts
the PNG on the clipboard, ready to paste into a chat; browsers allow that only on `localhost`,
so a colleague who opens malzeit at a network address downloads the image instead.

Share in the inspector's header turns the board into a room: malzeit asks for your screen name the first
time, and the address becomes the room's link, which the dialog lets you copy. On the machine
running the server it shows one link for each address the server prints for colleagues, in the same order. Whoever
opens the link types a screen name and is in. Everyone in the room draws at the same time; a
stroke, a move or an erase shows on the other boards while it happens. Each person's pointer
shows on the others' boards as a dot in their colour with their name. The inspector's
header shows everyone in the room by the first letter of their name, also when it is collapsed;
click someone to follow that person, so that your view shows
what theirs shows, and click it again, or pan or zoom yourself, to stop. Undo and redo take
back only your own changes, also when you erased or moved what a colleague drew. While
someone writes in a note, a shape or a text, the others see it outlined in that person's
colour with their name. If a colleague changes a text while you have it open, your field says
so, and when you finish, malzeit asks whether to keep your text, theirs, or both, yours then
in a copy next to it. Opening a
file in a room asks first, because it replaces the board for everyone. In a room the same
button shows the link again, and so does the inspector when nothing is selected, with Copy,
New room and Leave. Leave goes back to your own board, which a room never changes. New room,
there or in the menu, leaves the room, which goes on for the others, and starts a new, empty one, for example for
another group of people.

A room lives in the server's memory: it stays while someone is in it and for 24 hours after
the last person left, and is gone after that or when the server stops. Your browser keeps a
copy of the last five rooms you were in; when the server no longer knows a room, malzeit
offers to share that copy as a new room. A room is no place to keep a board: save it to a
file. Each browser tab in a room keeps one connection to the
server open, and a browser opens at most six to one server, so use rooms in at most five tabs
of the same browser; one tab per person is the normal case.

Everyone in a room runs the same version of malzeit. Each browser tells the server which
version of the board format it can draw; a room takes no browser that draws less than the
newest one that joined it. A tab that was open while the server was upgraded, and someone who
joins with the newer version, therefore cannot share a room: the older tab says that the room
uses a newer malzeit and offers to reload the page, which brings the new version
([ADR-6HR66APX](docs/adr/6HR66APX-a-room-takes-no-browser-that-draws-an-older-file.md)).

Drag with the middle button, or hold the space bar and drag, to move the canvas. Turn the
wheel to zoom, or use the buttons at the bottom left, which step through 10% to 800%; click
the percentage between them to go back to 100%. On a touchscreen, drag with one finger to move
the canvas and pinch with two to zoom; fingers never draw or select, so the mouse and a pen do that.

`1` shows the whole board, at 100% at most, and `2` shows what is selected, at 200% at most. `W` shows or hides the overview map at the bottom right, a small
picture of the whole board with the names of its frames and the view as a rectangle: click on it to go there, or drag the rectangle to move the view along.
It follows changes of the board a moment later ([ADR-6J3WQSQ7](docs/adr/6J3WQSQ7-the-overview-map-is-drawn-late-and-only-its.md)). The three also have buttons beside the zoom, and the browser
remembers whether the map is open.

Ctrl+F or Find on the board in the menu searches the text on the board: notes, texts, shapes, connectors, the names of frames, the sources of
diagrams, and the names and descriptions of images. Upper and lower case and accents make no difference, and text formatted with Markdown is found as it reads. Enter goes to
the next hit and Shift+Enter to the one before, frame by frame and from the top left to the bottom right. The view moves only when a hit is not in sight
or too small to read. Every hit has a line around it that nobody else sees. Escape closes the search and selects the hit you are at.

On a phone or a tablet malzeit is for looking: the board fills the screen, with its name and the zoom, and
nothing on it can be changed. Open a room's link there and type a screen name, and you see what the others draw
([ADR-6J0Z7ER7](docs/adr/6J0Z7ER7-touch-only-moves-the-view-and-where-the-finger-is.md)).

Add
`?tune` to the address for a panel that changes how strongly the pen smooths, how closely
a stroke has to match a shape to be recognised, and how pictures are scaled and encoded, with
the format and size the last picture got.

## Let a coding agent draw with you

A coding agent such as Claude Code can join a room as one more person. You ask it in its own window, for
example "draw the states of the selection on the board" or "turn the note about the release into
Markdown", and everyone in the room sees what it draws. malzeit itself holds no AI
([ADR-6HYG7N48](docs/adr/6HYG7N48-a-coding-agent-joins-a-room-from-outside-through-a.md)).

Select something and say "this note" or "what I have selected", and tell the agent your screen name: it then asks your malzeit
what is selected. To name one exact object, copy the first eight characters of its ID, which the inspector shows
beside what is selected, and say "make 3f2a91bc green".

The folder `agent/malzeit-room` in the unpacked zip is all it needs, with Python 3.9 or later. For Claude Code, copy
it to your skills:

```bash
mkdir -p ~/.claude/skills
cp -r agent/malzeit-room ~/.claude/skills/
```

On Windows, copy it to `%USERPROFILE%\.claude\skills\malzeit-room`. Then start Claude Code anywhere, give it the
room's link and say what you want. For another agent that can run commands, tell it to read `SKILL.md` in that folder.
After an upgrade of malzeit copy the folder again: a room refuses a tool that is older than its board.

The agent shows as "Claude (AI)" in the row of people. It can take back its own changes, but keeps an object
of its own that you have changed or connected something to since. Until it leaves it knows
its own objects by the names it gave them, so that it can correct a drawing. A frame it moves takes along what it
holds, as yours do. After each change its tool tells it what probably looks wrong, such as text that does not fit or an
arrow through a word ([ADR-6J145SFH](docs/adr/6J145SFH-the-agent-s-tool-estimates-how-large-texts-are.md)). It leaves when you tell it to. Before you
use it, know this:

- **The board leaves your machine.** What the agent reads and sees, handwriting and names included, goes to the company that
  runs its model. It joins only rooms whose link you give it. Ask the others in the room, and
  at work check that you may.
- **It can do more than draw.** The tool changes only the board, but the agent runs on your machine with the rights
  you gave it. Anyone in the room can write on the board, also a text meant to mislead an agent. The skill tells it to
  take instructions only from you; that is a rule and no guard, so read what it asks permission for.
- **It sees the board only while somebody has the room open.** To read handwriting or check its own drawing it asks for a
  picture, which an open malzeit tab in the room draws, also one in the background. A small eye at its avatar shows when it
  looked, and the avatar's tooltip keeps the time. Nobody is asked first
  ([ADR-6HZYZN9P](docs/adr/6HZYZN9P-an-agent-sees-a-picture-of-the-board-that-an-open.md)).
- **It can ask what you have selected.** Your open tab tells it only when it asks, and only you see that it did, by the same
  eye. It goes by the screen name, so whoever is in the room could ask for anyone's selection
  ([ADR-6J3ZCCPQ](docs/adr/6J3ZCCPQ-an-agent-asks-one-person-s-open-tab-what-is.md)).

## Run it as a shared server

The same zip also runs as a server that stays up for weeks and that a team shares, for example
when colleagues cannot reach each other's laptops. Unzip it on the server, here to
`/opt/malzeit`, and start it as on a laptop:

```bash
/opt/malzeit/malzeit.sh --port 8080
```

Colleagues open `http://<server>:8080/` and draw. A board that is not shared never reaches the
server: it stays in the browser and in the files saved from it. The server holds only rooms,
in memory, and writes nothing to disk. Anyone who can reach the port can open malzeit and make
rooms, and anyone who has a room's link can join it, so put the server where only colleagues
reach it.

The server answers only to the names it knows: IP addresses, `localhost`, and the machine's
name as the system gives it, its first part and that part with `.local`. A page of another
site cannot change anything on it, and cannot read its answers by making its own name point at
the server. Colleagues who open it under another name, such as its full DNS name, get status
403 until it is started with that name: `--allow-host malzeit.example.com`, once for each
name ([ADR-6HR7N7Y5](docs/adr/6HR7N7Y5-the-server-answers-only-to-known-host-names-and.md)).
A connection that sends or takes nothing for 30 seconds is closed, so a client that sends
half a request holds no thread; event streams carry a comment every 15 seconds and stay open.

To start it with the machine, a systemd unit such as this one, saved as
`/etc/systemd/system/malzeit.service` and started with `systemctl enable --now malzeit`:

```ini
[Unit]
Description=malzeit whiteboard
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 /opt/malzeit/server/run.py --port 8080
DynamicUser=yes
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

The server needs no account or folder of its own, which is what `DynamicUser=yes` gives it.
`journalctl -u malzeit` shows its log: the addresses it printed at start, and one line per
request other than the messages a room took. Stopping or restarting the service ends every
room; the browsers keep their copies and offer to share them again. A tab opened before an
upgrade has to be reloaded before it can share a room on the new server.

`/info` on the server, such as `http://<server>:8080/info`, shows which build it runs (version,
commit and build time), the settings of its rooms and the fixed limits. "About malzeit" in the
menu opens it, and when the tab still runs another build than the server, the page shows both.
Anyone who reaches the server can open the page, so it names neither the hosts given with
`--allow-host`, nor the address the server listens on, nor how many rooms are in use.

What keeps the server's memory within bounds:

- A room with nobody in it expires. The server removes it, with its board and pictures, 24
  hours after the last person left, or after it was made if nobody joined. A room with
  someone in it never expires. `--empty-room-hours 72` sets another time; fractions such as
  `0.5` work. Whoever opens the link of an expired room is told that the room is gone, and is
  offered the copy their browser kept, as after a restart.
- The server holds at most 100 rooms at a time; `--max-rooms 500` sets another number. At the
  limit a new room takes the place of a room nobody is in: first a room nobody ever joined,
  the oldest, then the room that has been empty longest. A room nobody has joined yet is kept
  for its first minute, so that whoever shared it gets in. Share fails for two reasons, and its
  message says which: every room the server can hold has someone in it, or too many new rooms are
  waiting for someone to join them. The second passes within a minute. It comes at the limit, when
  one of the rooms was made in the last minute and nobody has joined it, and on a server with free
  places too, at the 10 rooms of the next point
  ([ADR-6J5CE07S](docs/adr/6J5CE07S-a-room-s-board-lives-in-the-server-s-memory-on-a.md)).
  A room holds at most 20 MB of board and 100 MB of pictures, so 100 rooms at their limits are
  12 GB.
- At most 10 rooms nobody has joined yet are held at a time; a new room beyond them takes the
  place of the oldest of them once it is a minute old, and is refused before. A script that
  makes rooms in a loop therefore pushes out at most 10 rooms people used, then only its own.
  A script that also joins and leaves each room can still empty the server: malzeit has no
  accounts, and only access control in front of it, such as a reverse proxy with a login,
  stops that.
- A room's board holds at most 20,000 objects, and one change at most 40,000 patches. The
  objects are five times the large board of nine 4K screens of handwriting, and the patches are
  enough to put one full board in place of another, as opening a file in a room does. The server
  refuses a change or a new room above either, so that no one in a room holds it up with a huge
  change, and the person sees that the board is full, or that the change is too large to send or
  the board too large to share. `--max-objects 50000` and
  `--max-patches 100000` set other numbers, for a team with very large boards or a small
  machine that wants tighter limits; each takes a whole number from 1. The browsers in a room
  learn the numbers when they join and take back a change above them without sending it.
  Whoever raises `--max-objects` gives `--max-patches` twice that number, or a full board cannot be
  opened over another. Raising them leaves the 20 MB board and the 24 MB request in force: past about
  500,000 patches a change no longer fits into one request.
- A browser that stops reading, such as a laptop gone to sleep, is cut off once 8 MB of events
  wait for it, not counting the largest of them, since one change can be as large as a board. It
  connects again by itself when it is back and gets the board as it is then.
  While a browser on a slow line takes a large board, as many events as the board's size may
  wait behind it, so that it is not cut off over and over.

A reverse proxy in front of malzeit, for HTTPS or a name without a port, has to pass the
event stream `/api/rooms/<uuid>/events` on as it comes, without buffering, and leave it open.
The server sends `X-Accel-Buffering: no` with it, which nginx obeys; other proxies need
buffering switched off for that path. A quiet stream carries a comment line every 15 seconds,
so a read timeout of a minute is enough. Requests are up to 24 MB, a board of 20 MB and
some room, which is more than nginx takes by default (`client_max_body_size 24m;`). With a lower
number, opening or sharing a large board fails. The proxy has to pass on the browser's `Host`
with its port (nginx: `proxy_set_header Host $http_host;`, since `$host` drops a port such as
`:8443`), and malzeit needs the proxy's name with
`--allow-host`; without both, the server refuses the page's requests with 403. Start malzeit
with `--host 127.0.0.1` then, so that only the proxy reaches it.

Every tab in a room holds one connection for its event stream, and a browser opens at most six
to one server. With all rooms on one server that is about five room tabs per browser, whatever
the rooms; tabs that are not in a room do not count.

## Short links for a demo

On a public demo server, a room's link is too long to type or read out. Started with

```bash
./malzeit.sh --allow-short-links --unsafe
```

the server fetches a short link from [is.gd](https://is.gd) for each room, once, such as
`https://is.gd/x0wJWF`, and the page shows it under the room's link. Both options are off by
default. Do not use them on a server at work:

- is.gd, an outside service, learns the link of every room, and whoever has a room's link can
  join it.
- The code of a short link has about six characters. It can be found by trying, unlike the UUID in
  the room's link.

`--unsafe` says that you accept this: without it, the server does not start with
`--allow-short-links` and says why. Alone it changes nothing. Without the two options malzeit never
contacts is.gd, and no page can switch short links on
([ADR-6J5CE00M](docs/adr/6J5CE00M-malzeit-makes-no-requests-to-outside-services.md)).

The short link leads to the address the page was opened at, so open malzeit at the address your
visitors use; a page at `localhost` gets none. When is.gd does not answer, only the room's link
shows.

## Develop

```bash
./build.sh              # everything, as above: packages, build, release zip
python3 dev/verify.py   # every check CI runs, in CI's order, stopping at the first failure;
                        # about a minute and a half. --skip e2e leaves the browser tests
                        # out, --list shows the steps
```

`dev/verify.py` is the one command to run before a pull request. Its steps, one by one:

```bash
cd web
npm run dev             # Vite dev server with hot reload, at http://localhost:5173/; it
                        # has no room API, so sharing a board needs the Python server
npm run check           # types (svelte-check)
npm run knip            # dead code: files, dependencies and exports nothing uses
npm run jscpd           # duplicate code in web/src and server/; fails above 2%
npm run build           # build into web/dist, which the Python server serves
npm test                # unit tests (Vitest); after a build also checks the built files
npm run e2e             # browser tests (Playwright) on the build, through the Python server;
                        # once per machine first: npx playwright install chromium.
                        # MALZEIT_E2E_PORT=8770 moves their server from port 8765
MALZEIT_LOAD=1 npx playwright test e2e/load.spec.ts
                        # eight pages on a board of 2000 objects for a minute; prints the
                        # lag of each change and the server's processor time
MALZEIT_BENCHMARK=1 npx playwright test e2e/benchmark.spec.ts
                        # boards of 1 to 100 4K screens: size, time to open, whether the
                        # browser keeps them, panning speed
cd ..
python3 -m unittest discover -s server/tests -t server   # server tests
python3 -m unittest discover -s agent/tests -t agent     # tests of the coding agent's tool
python3 dev/check_adr.py                                 # decision records; --list prints them all, and
                                                         # --skip openspec/changes/archive leaves out history
python3 dev/check_scenarios.py                           # scenarios without a browser test,
                                                         # tests without a scenario
python3 dev/check_citations.py                           # comments that cite no requirement
python3 dev/check_names.py                               # names that the glossary has replaced
python3 dev/check_licences.py                            # licences of the packages in web/dist
python3 dev/package.py                                   # the release zip from web/dist
ruff check server dev agent                              # Python lint (ruff.toml), if ruff
                                                         # is installed; CI always runs it
```

A release is an annotated tag `v<version>` on `main`, with the version of
`web/package.json`. Pushing the tag starts the `release` workflow
(`.github/workflows/release.yml`): it builds the zip, runs the tests and makes the GitHub
release with the zip attached and the tag's message as its text. Only its last job, which
makes the release from the zip the build job left, may write to the repository.

The server's room interface takes and gives JSON; live updates come as Server-Sent Events,
behind one transport interface in `web/src/room/`. They stay that way until they are measured
to be a problem ([ADR-6HPH4VR6](docs/adr/6HPH4VR6-live-updates-stay-on-server-sent-events-and-post.md)).

| Request | What it does |
|---|---|
| `POST /api/rooms` with `{"objects": [...], "version": 5}` | Creates a room with that board; answers `{"id": "<uuid>"}`, or 503 when it has no free room; the header `Malzeit-Refusal` says why: `rooms-in-use`, or `rooms-waiting` when it helps to try again in a minute |
| `GET /r/<uuid>` | The app's page, which then joins the room |
| `GET /api/rooms/<uuid>/events?client=<id>&name=<name>&version=5` | One person's event stream: `welcome` with the board and the people, then `change`, `progress`, `presence`, `joined` and `left`, and `outdated` when a newer malzeit joins, after which the stream ends. For [pictures of the board](docs/adr/6HZYZN9P-an-agent-sees-a-picture-of-the-board-that-an-open.md): `draw` asks a page that joined with `&draws=1` for one, `picture` brings it to whoever asked, or says why there is none, and `looked` tells the others. For [what somebody has selected](docs/adr/6J3ZCCPQ-an-agent-asks-one-person-s-open-tab-what-is.md): `tell` asks the page of that person, which joined with `&selects=1`, `selected` brings the ids or says why there are none, and `looked` tells that person alone |
| `POST /api/rooms/<uuid>/messages` with `{"client": "<id>", "version": 5, "messages": [...]}` | One browser's `change`, `progress`, `presence` and `leave` messages, in order, and those for a picture of the board: `look` asks for one, `drawn` is a page's answer to `draw`; and for a selection: `selection` asks for that of one person, `told` is the page's answer to `tell`; 403 from someone not in the room, 413 for a change or a board above the limits, 429 when too many pictures and selections are asked for |
| `PUT /api/rooms/<uuid>/pictures/<hex>` with a PNG or JPEG | Adds a picture to the room under the hex SHA-256 of its bytes, before the change that shows it; refused with 400 for a wrong name, type or hash, and with 413 above 4 MB, for more than 16 million pixels, or when the room's pictures would pass 100 MB |
| `GET /api/rooms/<uuid>/pictures/<hex>` | The picture's bytes, which never change |
| `POST /api/rooms/<uuid>/short-link` with `{"link": "<the room's link>"}` | The room's short link, as `{"link": "https://is.gd/…"}`, with `null` when is.gd gives none; 404 on a server without [short links](#short-links-for-a-demo) |
| `GET /api/addresses` | The addresses for colleagues as `{"links": [...]}`, in the order of the start output, but looked up again for each request |

Objects travel as a `.malzeit` file holds them: a stroke's `points` is compact text
([ADR-6HRH9JCS](docs/adr/6HRH9JCS-pen-strokes-are-stored-as-rounded-steps-in-a.md)), which
the server keeps as it is. `version` is the highest board format version the browser can draw (`FORMAT_VERSION` in
`web/src/engine/format.ts`). A room keeps the highest one it was sent. The three requests
that carry it are refused with 409 for a lower one, and a browser that joins with a higher one
takes everyone below it out of the room with `outdated`. A request without a version comes
from a malzeit older than this check: the event stream and the messages get 404, as for a room
that is gone, and a new room gets 409.

Every request gets 403 when its `Host` names a host the server does not answer to, and a POST
or PUT also when its `Origin` names another scheme, host or port than its `Host`.

## Layout

| Path | Holds |
|---|---|
| `malzeit.sh`, `malzeit.cmd` | Start scripts; they pass their arguments to the server |
| `build.sh`, `build.cmd` | Build scripts: the browser app and the release zip |
| `release/` | The release zip `build.sh` packs (not in the repository) |
| `server/` | The Python server (standard library only) and its tests |
| `web/` | The browser app: `src/engine/` is the canvas engine in plain TypeScript, `src/ui/` the Svelte components around it, `tests/` the unit tests, `e2e/` the browser tests |
| `agent/` | `malzeit-room/`, the tool and skill through which a coding agent joins a room, one folder that works on its own; `tests/`, its tests |
| `testdata/frames/` | Boards with frames in frames as JSON: which frame each object is in, and the drawing order. The browser's tests and those of the agent's tool both run them |
| `testdata/objects/` | Objects malzeit draws and does not draw, as JSON. The browser's tests and those of the agent's tool both run them |
| `testdata/texts/` | How large texts are and where those of connectors lie, as JSON. The browser's tests and those of the agent's tool both run them |
| `testdata/rooms/` | Cases for the rules of a room as JSON: changes with the board they end with, and messages the server takes or refuses. The server's tests and the browser's run them, and those of the agent's tool run the changes |
| `docs/vision.md` | The product: the problem, the users, the first and second version, open questions |
| `docs/missing-features.md` | What malzeit lacks compared with Miro, Figma, Excalidraw and other tools, and what it should get |
| `docs/glossary.md` | The official names of the things in malzeit |
| `docs/ui-philosophy.md` | How the controls are arranged, and where a new one goes |
| `docs/ADR.md`, `docs/adr/` | Decision records: why things are the way they are. `docs/adr/` holds the active ones, `docs/adr/superseded/` the replaced ones |
| `openspec/` | Specifications of what malzeit does, and the changes on the way ([OpenSpec](https://github.com/Fission-AI/OpenSpec)) |
| `dev/` | Scripts for development: `verify.py` (every check CI runs), `new_adr.py`, `check_adr.py`, `check_scenarios.py`, `check_citations.py`, `check_names.py`, `check_licences.py`, `package.py`, `lucide_icon.py` (turns a Lucide icon into a line of `web/src/ui/icons.ts`), `cut_fonts.py` (makes the fonts in `web/src/engine/fonts/` from their originals), `measure_fonts.py` (writes how wide their characters are, for the coding agent's tool) |
| `.github/` | CI: `workflows/check.yml` runs the checks on every pull request and on `develop` and `main`, `workflows/release.yml` makes a release from a tag, `dependabot.yml` asks for dependency updates once a week. The workflows use actions by commit, with the version in a comment; Dependabot moves both |
| `CLAUDE.md`, `web/CLAUDE.md` | Instructions for the AI agents that write most of the code: the constraints, the layout, how work is done |
| `.claude/` | Claude Code's part: `settings.json` (commands allowed without a question, a hook that checks the checkout when a session starts) and `skills/`, which holds links to `.agents/skills/` and what `./apmw install` adds |
| `.agents/` | The OpenSpec skills, where OpenSpec installs them |
| `apm.yml`, `apm.lock.yaml`, `apmw`, `apmw.cmd`, `apm/` | The agent skills this project uses, installed with `./apmw install`: `apm.yml` names the package by commit, with its version tag in a comment, and `apm.lock.yaml` records what was installed |
| `LICENSE`, `LICENSE-lucide`, `LICENSE-mermaid`, `LICENSE-packages`, `LICENSE-fonts` | malzeit's licence, that of the Lucide icons it copies, that of Mermaid with what Mermaid itself takes from others, those of the other packages in the built app, and those of its fonts |
| `ruff.toml`, `.editorconfig` | The lint rules for the Python code; indentation and line ends for editors |

## License

MIT, see `LICENSE`. The standard icons in `web/src/ui/icons.ts` are copied from
[Lucide](https://lucide.dev), under the ISC licence and, for those Lucide took from Feather, the
MIT licence; both are in `LICENSE-lucide`. The built app holds [Mermaid](https://mermaid.js.org)
and its language package, under the MIT licence in `LICENSE-mermaid`. It also holds code of
[Svelte](https://svelte.dev), [@noble/hashes](https://github.com/paulmillr/noble-hashes),
[clsx](https://github.com/lukeed/clsx), [Vite](https://vite.dev) and
[Rolldown](https://rolldown.rs), all under the MIT licence; their texts are in
`LICENSE-packages`. Its fonts are cut from [Inter](https://rsms.me/inter/),
[Source Serif 4](https://github.com/adobe-fonts/source-serif), [JetBrains Mono](https://www.jetbrains.com/lp/mono/) and
[Shantell Sans](https://shantellsans.com), under the SIL Open Font License 1.1 in `LICENSE-fonts`. The release zip
holds all of these files.

The fonts are in the repository as the built app uses them, so a build needs no font tools. `dev/cut_fonts.py` made
them; the comment at its top says how to run it again, for a new version of a font. Run `dev/measure_fonts.py` after it, which
writes the widths of their characters for the coding agent's tool.

A new package in the built app needs its licence text in `LICENSE-packages`, and so does one
whose licence text changes with an update. `dev/check_licences.py` compares the build with the
licence files and names what is missing.
