# How malzeit's interface is arranged

This page gives the principles behind the layout of the page and how to place a new control.
The layout itself, and the prototypes it was chosen from, are in the decision record
ADR-6HP8KHFY. `vision.md` says who uses malzeit: engineers in a call, drawing with a mouse
about 95% of the time.

## The page

```
+--------------------------------------------------------------+-----------+
| [=] Board name          [ tools with their keys ]            | Inspector |
| [ search panel ]        [ the tool option bar ]              |  people,  |
|                   +---------------------+                    |  Share    |
|                   | quick bar           |                    |-----------|
|                   +---------------------+                    |  style    |
|                      [ selection ]  [ popover ]              |  details  |
| [ hierarchy panel, or its button at the edge ]               |  room     |
|                         [ a notice ]                         |           |
|                   [ the hint bar ]                           |           |
| [zen] [- 100% + all sel map] [undo redo]    [ overview map ] |  hint     |
+--------------------------------------------------------------+-----------+
```

## Principles

**Show what will happen before it happens.** Where one action can have several outcomes, people see
which one it will be before they press, drop or confirm, and need not try it and undo. Pointing at a dot
beside a shape shows the copy a click would add; the object either end of an arrow would stick to is
highlighted, the line stops where it will after the release, with a ring around an end that goes to its place inside the object;
the frame a dragged object would go into and what a frame being drawn will hold are highlighted too; what the eraser would take is faint. The hint stands where the action is:
in the mouse pointer, on the handle, or as a faint picture of the result on the board. A tooltip
explains more, but is not enough alone, since it comes late. A name says what an action reaches: Delete
frame and contents, Lock group. While files are dragged over the page, a line beside the pointer says what the
drop will do. Where the outcome is
clear anyway, there is no hint, so that the board stays quiet. The mouse pointer shows what a drag would do with
the keys that are held, and "move" only where the whole object moves; the handle it would take is filled.

**Place a control by how often it is used.** What is used all the time is closest to the work:
the tools at the top centre, the quick bar at the selection itself. What is used now and then
sits at the edge: Zen Mode, zoom, the whole board, the selection and undo at the bottom left, the inspector on the right. What is used a
few times a session goes into the menu at the top left: open, save, the description and tags, export, find, a legend, a new board or room, the
user guide, which opens on the web, and the help on what shapes mean. The switch for the key hints is there too.
The version is the menu's last item, with the longer one on the server's page `/info`.

**One button for a family of tools.** All shapes share one toolbar button with one key,
`R`: the button shows the shape last chosen. Line and arrow share the connector button the same
way: `L` and `A` pick it with Line or Arrow, and it shows the one last chosen.
The toolbar stays short, and a sketch that needs many boxes of one kind needs one choice.

**Simple things stay simple.** A mockup of a user interface can go up to the look of a finished product, and nobody who
only wants a box has to deal with what that takes (ADR-6J3TZBBB):

- Defaults stay plain: a new shape has no gradient and no shadow.
- Advanced settings are only in the inspector, not in the quick bar, and add no button to the toolbar.
- Settings that belong to a choice appear once that choice is made, as Wrap and Cut off do for code.
- What has a place on the board, such as the end of an arc or the direction of a gradient, is dragged there, with the
  exact value in the inspector. Where two such handles would be in one place, the one of the less common setting steps aside: that of a
  gradient moves along its line until the handle of a corner or an arc's end is free.

**Back to Select, unless the tool selection lock is on.** After one object the next step is mostly to move or change
it, so a tool goes back to Select with the new object selected. The pen, the highlighter, the eraser and the laser pointer stay. The lock is
for several objects in a row. It stands first in the toolbar, apart from the tools, because it is about
all of them (ADR-6HZZWB72).

**The active tool's choices in the tool option bar.** While the pen, the highlighter, the shape tool or the
connector tool is active, the tool option bar hangs centred below the toolbar, in the look of a
floating panel, with that tool's choices all visible: the shapes; Line, Arrow, the three
routes for new connectors and the words for arrows; the pen's six colours with a button for all others, its width and the recognition switch; the highlighter's own colours and width. One
click picks, the chosen ones look pressed, and the bar goes away with another tool. The small
arrow beside the pen, highlighter, shape and connector buttons picks the tool and so opens the bar; it
opens no menu. The bar is a shortcut to what the inspector shows for the tool, which stays the full
view: both show the same style, and fills, outlines, heads and where a stuck end stops are only in the inspector. The
recognition switch is one switch shown in two places, at the end of the toolbar and in the
pen's tool option bar.

**Shapes by what they mean, then the plain ones.** Wherever a shape is chosen, the seven with a meaning
come first, under "What happens" and "What exists", then the plain shapes, and last, under "More shapes", the further
ones of a flowchart, the polygon and the arc. The headings teach the
difference while people pick. The tool option bar and the quick bar's menu write the names out; the inspector and
the menu at an arrow's end have icons with tooltips, because they have less room. The tooltip of a shape with a meaning says in a sentence
what it stands for, the same sentence as in the help and in a legend. That of a further shape says what it often
means in a flowchart, which the board does not hold it to, that of the polygon how it is drawn, and that of the arc what a fill makes of it.

**A handle shows what its corner is.** On a polygon a diamond is a sharp corner and a circle of the same size a smooth one. Alt+click switches one,
and the tooltip of the handle says so, as nothing else on the board would. The inspector's Sharp and Smooth are for all corners at once, and
like other settings that few need they are neither in the quick bar nor in the tool option bar.

The words in the tool option bar of the connector tool are the one part that is about an object already drawn: a click
puts a word on the arrow drawn last. They are there only while the tool selection lock is on; without it the new arrow is
selected, and its quick bar has them under Word. They are grey while there is none, so that nothing moves when they
can be used, and grey words still have a tooltip, which says what to do first. They stand there and
not beside the arrow, where they would lie over the drawing and in the way of the next arrow
(ADR-6J5CE17W). They are not in the inspector. An offer that follows an action goes into a
fixed place like this one, and never takes a press or a letter key from the next action.

The Mermaid button is no tool, but the bar serves it too, with the six diagram types to start from. They take
the place of the active tool's options until a type is picked or they are closed, which leaves the tool
as it is. `M` adds a flowchart at once, since a key that is learned should not open a choice.

A choice of one value out of a few in the quick bar, such as the shape kind, the fill or the line
colour, is a button that opens a small panel below it (above it when there is no room below) and
closes after the pick. A colour's panel is the palette: rows of six colours, the ones used
last that the palette does not have, Custom… for the picker and Edit palette… for the names; both take the palette's place. A pick from the palette is one
click. The picker stays open for several tries, the board follows, and closing it makes one change
of them. The loupe is in the picker, beside the hex value, since it is one more way to find a colour there. "+" is below the values, because a colour is found first and
kept then. Where a few colours stand side by side, one more button after them opens the same palette;
it shows the colour in use when that is none of the few. The line colour's button shows the colour as a ring and sits right after
the fill, whose button shows a filled square, so the two are told apart at a glance. The pen's
tool option bar keeps its six colours side by side, since it is there to show all choices at once, and a
note's quick bar keeps the note colours side by side too: that bar is short, and a note's colour
is what is changed most often. The width is a button too, showing
the width as a line; it opens the width control, a track of stops with the exact width beside
it, ten for lines and eight for the highlighter that fit the text sizes, which stays open for several tries and closes on Escape or a press elsewhere. The inspector shows
the same control in the popup of Stroke, so one control sets a width everywhere. The text size works the same way:
its button shows the number, and its control has five sizes and a field for any other. Sizes are called by
their number, since one between the five has no name. For the shape and the connector tool the inspector shows the
size of new ones, which is remembered apart from that of texts (ADR-6J3DSGBV). The fonts are four buttons, each name in its own font,
and pointing at one shows it on the selection, as pointing at a colour does. A popover beside the
selection is for things that stay open, such as an image's details.

**Show the keys.** Every tool button shows its key, and the menus show the keys of their items.
People learn the keys by seeing them, and in a call the hands are on the mouse most of the time,
so a button is never only reachable by key. Every control has a tooltip with its name and its
key, unless it bears its name and there is nothing more to tell, as on Add grid, and with the current setting in a second line where that matters, such as the pen's colour
and width; the key comes from the same place as the one in the menus. Tooltips are white like
the panels: colour would look like a state.

`?` opens the keyboard shortcuts, a dialog with all keys, for looking one up. A new key goes into the table in
`web/src/engine/keys.ts` with a few words on what it does, and the dialog, the menus and the tooltips take it from there
(ADR-6J3JVQRP). Look there first which keys are taken: at one place a key has one meaning, and Ctrl with N, T or W belongs to the browser.

The keys that change an action stand in the hint bar at the bottom centre while it goes on: Shift and Ctrl
during a drag, Enter and Backspace for a polygon, and Escape during every drag. The bar names only keys that do something right then, so it is
worth reading when it appears. A held key looks pressed and its words are underlined, and nothing moves. The tool or drag that
reads a key brings its words along (ADR-6J149YDE), so such a key is not listed anywhere else. The line lies below all controls and takes
no press. Key hints in the menu switches it off, which people do once they know the keys.

**Shift is the larger step, Ctrl leaves the stops.** Wherever a key, the wheel or a drag on a control changes a value in steps, Shift takes
a larger step and never a finer one: ten steps in a number field and in the colour picker, 10 units for the arrow keys on the board, two stops in the
width control. A control with fixed stops gives the values between them with Ctrl, which places freely on the board too, and its tooltip
names the key (ADR-6J3YG1G5). A new control with steps follows this, and Ctrl with the wheel over it must not zoom the page.

**Enter opens, Escape goes back to the object.** Enter does what a double-click does on the one selected object, and every control that opens
the same shows the key. Escape ends writing, cropping and the editors of diagrams with the object selected; a press on the board ends them and does what it always
does (ADR-6J38DJX5).

**Escape during a drag means "never mind".** Whatever the tool, everything goes back to how it was at the press, the view too, and the
rest of the drag does nothing (ADR-6J3F77ZY). Of several things begun, it ends the innermost: a drag before cropping or Zen Mode, the corner
being set before the polygon.

**Lost? Escape leads back.** Each press ends the innermost thing going on and never changes or loses anything finished, and pressed often enough it ends at
the plain board with Select and nothing selected (ADR-6J3VB48W). The order is in the spec `giving-up`. A new tool, panel, dialog or mode follows the rule and adds its line to the
states in `web/e2e/escape.spec.ts`, or in `escape-room.spec.ts` when only a room has it. What may lie under a menu or a dialog
asks `coversPage` in `Popup.svelte` before it takes the key.

**Fingers move the view, and a phone is for looking.** A finger on the board pans and two zoom, whatever tool is
active; they never change anything (ADR-6J0Z7ER7). Where a finger is the main input, as on phones and tablets,
the controls above are not there: the board fills the window, with its name and "View only" at the top left and the
zoom at the bottom left, in buttons of 44 pixels. A new control does not go onto that page unless it helps with looking.

**The overview map shows where the view is, and is off until somebody wants it.** `W` or its button beside the zoom shows it at the bottom right, and it stays
open until the same switches it off, like the inspector, so Escape leaves it alone. It only moves the view: a click goes there, a drag takes the rectangle along, and nothing on it can be selected or
changed. The pointer says which it will be, a hand on the rectangle and a finger beside it. `1` and `2`, with their buttons, show the whole board and the selection, also without the map
(ADR-6J3WQSQ7).

**The search shows hits without touching them.** Ctrl+F opens a small panel below the menu, where the browser's own search would be of no use on a drawing. It has no button in the
toolbar, since it is used now and then and its key is known from everywhere. The hits have orange lines around them, a colour that the selection does not use, and nothing is selected while one steps through them, so no
quick bar covers the text and the others in the room see nothing of it. The view stays wherever it can. Escape selects the present hit, so the next key can work on it
(ADR-6J43QH7Q).

**The hierarchy shows what belongs to what, and is closed until somebody wants it.** A button in the middle of the left edge opens the board as a tree of frames, groups and objects.
It has no key and is closed on each visit, so that a small sketch stays as simple as it is. The panel is docked at the left, between the menu and the bottom bar, or floats where it is
put; its switch changes that. A click selects an object and moves the view only when it is not in sight. Dragging changes the frame, the group and the drawing order, the words at the pointer say
what a drop does or why it cannot be, and what goes into another frame moves there on the board too (ADR-6J5SPK5X). Many loose objects beside frames are one row, and the
frames around what is in sight stay at the top of the list, so that one always sees where one is.

**Zen Mode leaves only the board.** For showing a board in a call, `Z` or the button in the bottom left corner takes every control away and
makes the board read-only for this person (ADR-6J3F3EKB). The button that leaves it is at the same place, so a second click undoes the first. It is faint, so
that it does not disturb what is shown, and says "Leave Zen Mode" with its key once the pointer or the keyboard focus is on it. That stands in the place
of a tooltip, as Zen Mode shows no tooltips and no key hints. Notices and the message that the connection is lost still show. The grids
are not drawn, as they are aids for drawing, and no setting changes for that. A new control does not show in Zen Mode, and what it has open ends before Zen Mode begins. A key that only moves the view, such as `1`, works there, as the wheel and Space do.
The laser pointer is on there from the start, as one wants to circle things while showing a board and its trail is not on it (ADR-6J41JTXY); the mouse pointer
alone says so, and `K` lets a drag move the view instead.

**Typing ends the same way everywhere.** What was typed goes to the object it was typed for, also when the next press is on
another one. Enter takes it, and Escape leaves the field: a text is kept, a number dropped (ADR-6J34TPM6). Then the keys are the
board's again, so that Delete after Enter deletes the object and not a letter. Every field of the inspector gets this from `typedField.ts`.
While a number is typed, the board shows it already, on the page of the person who types alone (ADR-6J5PDGMN), and no control moves meanwhile.
Escape in a control of the quick bar closes it and drops the half-typed number.

**Never cover what is being edited.** The quick bar goes above the selection, below it when
there is no room above, and inside the board in any case. Popovers and the Mermaid source
editor open beside their object, to the right, else the left, else below. The source editor leaves
the board usable: a click beside its diagram or another tool closes it, as with the mind map editor, and
the text is kept (ADR-6HZZE9HR). After a click on the diagram or on a button the keys go on into its text, so that no
letter picks a tool by accident. A click on a part of the diagram puts the cursor at its source. Its list of suggestions opens only to finish a word, never
covers the line being written, and marks no name in advance, so that Enter does not replace a new name with an old one.
What the board cannot take is said below the text at once and never stops anybody from closing the editor: the text is there again when
it opens next, with a button to discard it (ADR-6J37SAJG).
While something is
drawn, moved, written or the board is panned, the quick bar hides. When the arrow keys move the selection, no pointer runs into the bar,
so it goes along and does not flicker at each press. The quick bar shows only with
Select and Lasso, which have none, so it never ends up under the tool option bar.

**The controls keep clear of each other.** No control lies over another one, since what is covered can be neither
read nor clicked. At the top the toolbar has the middle as long as there is room. Then it moves aside, just as far as the
name, or the people and Share beside a collapsed inspector, need. Then the name gets shorter. A board too narrow even for
that, such as one beside the open inspector in a window of 800 pixels, has the toolbar on a second line below the menu,
because a name of a few letters tells nobody which board it is. The tool option bar goes along with the toolbar, and the quick bar keeps below both lines. The toolbar rests while the
name is written: buttons that move with every letter are hard to hit. At the bottom a notice gives way to the quick bar, not
the other way round, since the quick bar is what the user is working with. It also stands above the hint bar. Somebody is reading it, so it moves only when
something would cover it, and then far enough not to be pushed along. The message that the connection is lost gives way in the same manner, at the top: people
go on drawing while it shows, so it stands below the toolbar and the tool option bar, and below the quick bar where that needs the place. It may show for
minutes, so unlike a notice it goes back as soon as it can. Presses go through it to the board, and a notice gives way to it. What opens from a button for a moment, such as a menu, may lie over
anything. The
overview map stays in its corner, and the others keep clear of it: the hint bar goes above it where the two would touch, the quick bar goes to its left, a popover above it. The map
itself goes above the bottom bar where there is no room beside it, and where there is none at all it does not show, and its button says so. The
search panel goes below the tool option bar where that reaches it, and a quick bar or popover at the selection goes below the panel. The
docked hierarchy panel begins below the search panel and ends above the bottom bar, and what is placed at the selection or in the middle goes beside it (`middleOf` in `placement.ts`); the floating one is put
where the user wants it, so the others may lie over it. A new bar over the board reports its place with `takesPlace` (`overBoard.svelte.ts`), and one more control at the top
goes into `topPlace` (`placement.ts`).

**Keep the frame quiet.** The board is a light neutral grey and is the page: grey sets it apart from
the white panels around it, and white frames and notes stand out on it, as on Miro's board. It is
the app's, not the board's: exports are white or transparent. The controls around it are small,
grey and flat, in one look shared through the custom properties in `web/src/ui/global.css`;
the dialogs share its `.ui-dialog` class as well, and a floating panel `.ui-panel`.
Nothing is coloured to draw attention: Share is a plain button in the inspector's header, not
a call to action. That a coding agent looked at the board shows as a small eye at its avatar, which goes by itself; the
avatar's tooltip keeps the time. The same eye shows a person that the agent asked what they have selected. Colour on the controls means a state, such as the active tool or a pinned
panel. The text in the Mermaid source editor is the exception: its colours tell keywords, names
and arrows apart (ADR-6HXBGJKS).

**Two views of the same object: the inspector is the full one, the quick bar the short one.**
The inspector shows everything about the selection, or about the next object of the active tool
when nothing is selected. The quick bar holds what is changed most often, the line colour and the width (the text size and the font for texts) or
the note colours, for shapes also their kind and fill, the colour of their text when they have one (and the corners when all are rectangles), for connectors their heads, route and word, and leads to the rest through Details or Edit
are also in the inspector, and Delete is also the Delete key, so nothing is reachable only from
the bar; each item of the More menu is also a key, a button on the bar or in the inspector, or a double-click on the object, except Convert to Mermaid, which is used seldom and only in the menu. What
is changed less often is only in the inspector: the position and size, because exact numbers are typed seldom and the hand does the rest, the opacity, a shape's outline style and a connector's line style, a note's
font, the weight and the letter spacing, a shape's alignment and text fit, a text's width, which is mostly set by dragging its side, Markdown or plain, and a diagram's look. The quick bar has only four steps for the corners; the inspector has the
exact radius, also for each corner. Select connected is in More and, under the same condition, in the inspector after Align; it has no key. Swap heads is in both under one condition too, in the inspector in the popups of Start and End, the two it swaps, and has no key either.

**The inspector says what the selection is, and the choices come when they are asked for.** Each property is one row with its name, a
small preview and its present value. The panel has no swatches and no style buttons, so that it can be read at a glance however many properties an object has
(ADR-6J64HS5H). A click anywhere on a row opens its choices in a popup at the left of the panel. The rows keep one order for every
selection and every tool, so that a property is always looked for in the same place:

| Row | Its value | Its popup |
|---|---|---|
| Position and size, without a name before it | X, Y, W and H, then the angle and the opacity once they are set | The same as fields, with Keep proportions as a lock beside W and H |
| Fill | The colour, Linear or Radial | None, Plain, Linear and Radial, both ends of a gradient on a bar with its place, and the colours |
| Outline, for connectors and pen strokes Line | The colour | The colours, and None for shapes |
| Text | The colour, or As the outline | The colours, for shapes also As the outline |
| Paper | A note's colour | The colours |
| Shape | Its picture and name | The shapes in four groups, one below the other: Happens, Exists, Plain and More |
| Corners, or Arc | The radius, or all four; an arc's angles | The radius for all corners and for each, Sharp and Smooth for a polygon; an arc's angles and hole |
| Stroke | A line in its style, and the width | The width, the style, the ends |
| Shadow, and Shadow colour for a custom one | None, Raised, Sunken or Custom | The four, and what a custom one is made of; for images too |
| Route, Start, End | The route, and the picture and name of each head | The routes; the nine heads in rows of five and four, Swap heads, and whether an end that sticks stops at the edge or at its place |
| Font | Font and size, then weight and letter spacing once they are set | All four |
| Layout | Alignment and fit of a shape's text, or the width of a text | The same, with a line that says what the fit does |
| Format | Markdown or Plain | The two, and Wrap or Cut off while something selected shows a block of code |

The colours come first, because they are looked at and changed most. A colour's value is the colour itself as `#rrggbb`, with two more digits only when it is
see-through, and all of them have one colour popup: a few colours, those used last, all of the palette, the wheel and the hex value.

A popup stays open while one tries things, and each change applies at once. One is open at a time, and another row switches it. The first Escape closes only the
popup, and a press on the board closes it and acts there as always. A popup never opens a further one: what would need one gets a row of its own, as
Shadow colour has. It may lie over the board, unlike the quick bar's panels, but not over the panel, so that the rows stay in reach.

A row's name is short and its value is what one would say about the object: "Left, overflows", not two settings with their names. A value too long for the row is cut
off, and the tooltip has all of it. Where the objects differ, the row names their values, or counts them. With objects of different kinds selected, a row shows when one of them has the property and changes only
those that do; shapes and connectors have one row Line then, because one colour and one width are for both. What a choice leaves without effect is not there: without an outline there is no row Stroke. None is a
colour of the outline, and a width of 0 means the same. Where None cannot be picked, as without fill and text, it is grey and its tooltip says why. A frame's outline has a third kind between None and Plain, Thin, for the edge every new frame has: that is no width, so it is not a value of
the width's field.

X and Y of what is in a frame count from the frame, which
a light tint shows, as a number alone would not say it, and the tooltip names the frame. A value that cannot be typed, such as the place of
an arrow that sticks to something, is shown without the field's grey ground. The proportions lock is dashed where the objects differ, and faint
where there is no choice, as for texts. A locked object has no lock for its proportions, so that the two locks are never in sight together.

What is no style of an object stands below the rows, in place and under a heading of its own: actions such as Align, and texts to read and write, such as a frame's name with its grids, an image's
description or a diagram's source. A popup would only hide them. The eye beside a frame's name hides its title on the board, as the eye of a grid hides that grid; a frame in
another one has none, as its title is never drawn (ADR-6JE00JZ1).

**The heading says what is selected.** It names one object by its kind, several of one kind by their number,
and mixed ones as objects, with the kinds in the tooltip. A Mermaid diagram goes by its type with "(Mermaid)", as a
flowchart can also be drawn with shapes. The start of the ID is in the menu with three dots beside the name of one object, because
only few need it: people who tell a coding agent which object they mean. A click copies it. Copy link stands below it, as a link is made from the same ID. A heading below does
not repeat the name. The names come from the engine's definition of each type of object, so a new type brings its
own. A long name takes a second line; the menu keeps its place.

**The connect dots around a shape draw the next one.** A selected shape or note has a dot outside each side, for
growing a diagram without a change of tool: a click adds a connected copy, a drag a connector. They are on
the canvas and not in a bar because their place says where the next shape goes. They stay while the text is
written, so that nobody has to leave the text first. Their blue is not the handles', which resize. The
quick bar keeps clear of them. What to add at the end of a connector dropped on the empty board is a menu
at that end, where the hand is, and it goes away with Escape or a press beside it.

**Actions on a selection go into the quick bar's More menu.** More (⋮), at the end of the quick
bar before the pin, lists everything that can be done with the bar's objects, each with its key:
clipboard actions first (Copy, Cut, Duplicate, Copy style, Paste style and Paste parts of style… once a style is copied, and Copy link for one object), then editing (Edit text, for a connector also Edit text at start and Edit text at end, Swap heads when two heads of a connector differ, Edit mind map, Edit source, Convert to shapes for a flowchart, Rename), then
arranging (Select connected when lines or arrows lead to more, Group, Ungroup or Remove frame, Rotate right and Rotate left, Scale…, the drawing order, Lock), then what makes something else of the objects and leaves them as they are (Convert to Mermaid, Export…), and Delete last. A new action
on a selection
joins the group it belongs to there; only one used very often also gets a button on the bar, as
Delete and Edit source have. Actions on the board rather than on a selection, such as Paste and
Select all, stay out of it.

**Rotating is done at the object.** The rotate handle stands above the selection border and turns with it, and the angle shows beside it
only during the drag. On a shape it is beyond the upper connect dot. The quick bar keeps clear of it as of the connect dots. Turns by 90° are in More, and the exact angle is only in the inspector, below
the size.

**Scaling hangs on resizing.** Alt at a corner handle makes a resize a scaling, and the hint bar says so during the drag, so nobody
has to know it before. Scale… in More is for an exact percentage, and for desktops that keep Alt with a drag for themselves. Its popover
holds one number and shows the result on the board before Enter. There is no button and no setting for it.

**Pasting a style can show first what it would change.** Paste parts of style… opens a list beside the
objects with each attribute that would change, its old and its new value, all ticked. It is for the
moment when a style should be taken only in part, so the plain Paste style stays one key without a
question. Enter pastes, Escape closes.

**Aligning has a menu of its own.** Its eight ways would double the length of More, so the quick bar
has Align beside Delete when several objects are selected, a menu of the same look with a key for
each item. The inspector shows the same eight as one line of buttons, below its rows.

**A frame has its grids on its own bar.** The grid button at the bottom left is the board's; a
frame's layout grids are a property of that frame, so Grids in the frame's quick bar opens them in a
popover beside the frame, where an image has Details, and the inspector shows the same list below
the frame's name. Before Grids stands the frame's fill, the one part of its look people change often; its outline is in the inspector. A list with several values for each grid does not fit a small menu, so it is a
popover that can be moved and pinned. Remove frame stands in More where Ungroup is, with the same
key: both take apart what holds the objects together and leave the objects.

**An image's mode is a detail, cropping is on the bar.** Fill, Fit and Crop are three buttons at
the top of the image's details, in the Details popover and in the inspector: the mode is chosen
seldom. Cropping a screenshot down to what matters happens often in a call, so Crop also stands
in the image's quick bar beside Details, and a double-click on the image or Enter opens it as one opens a
text. Cropping happens on the board itself, with no panel of its own; while it is open, Reset
takes Crop's place in the bar, and Enter, Escape or a click elsewhere ends it. The hint bar at the bottom
names the two keys, also with the key hints off, because nothing else on the board says how to get out.

**A mind map is edited where it is.** Its editor has no window: the nodes of the drawing take
clicks and keys on the board, and the quick bar holds the shapes of the selected node, Edit source
and Done instead of what it holds for the diagram. The keys stand in the hint bar at the bottom centre,
in the same look as the keys of an action, because here most of the work is done with keys that no
button shows; that line stays while the editor is open. The
colours are changed seldom and are only in the inspector. Text stays the way to edit every other
diagram, and an editor like this one is for types where text is the worse tool (ADR-6HX1JT4X).

**Locked objects show how to unlock them, and nothing that would not work.** Their quick bar holds
Unlock, spelled out, and More; the inspector shows Unlock in place of the rows, and their position and size to read only; and they
have a frame without handles.

**What the user moves stays where it was put.** A quick bar can be dragged by its grip and
pinned. A pinned bar or popover stays tied to its own objects, whatever is selected later, and
goes away only when it is unpinned, when a tool other than Select or Lasso is picked, or when
its objects are deleted. A style picked in it is also that of new objects, as from any other bar. A dashed line shows which objects it belongs to.

**Things that belong together sit together.** The board's name is next to the menu that saves
it, the people in the room next to Share, zoom next to undo because both are about the view and
the history rather than about one object.

The room's short link, on a server that gives one, sits right under the room's link, in the link
dialog and in the inspector, with a Copy button of its own. The room's link comes first, and the
short one appears under it when it arrives, so that it moves neither the link nor its button in the
inspector.

**The controls do not draw.** A click or a drag on a control never reaches the board, and keys
typed into a field are text, not tool keys.

## Placing a new control

Ask, in this order:

1. **Does it act on the selected objects?** Then it goes into the inspector, a style as a row of its
   own or into the popup of the row it belongs to, and anything else below the rows. A new row takes an entry in `inspectorRows.ts`, with its place in the order and its value in a few words, and a popup in
   `StyleRows.svelte`. If people will change it several times in a sketch, it also goes into the quick
   bar, as a button, a small menu or a popover, not as a field. An advanced setting, such as a gradient or a shadow, stays
   in the inspector only (see "Simple things stay simple").
2. **Is it a tool, something that makes new objects?** Then it goes into the toolbar with a key.
   Its style for new objects goes into the inspector's rows for that tool; the choices made most
   often while drawing with it also go into the tool option bar.
3. **Does it change the view or the history, or how the board takes the pointer, such as the grid and
   snapping?** Then it goes to the bottom left.
4. **Does it act on the whole board or the room?** Then it goes into the menu if it is used a few
   times a session, or into the room's part of the inspector if it is about the people.
5. **Does it open something larger, an editor or a dialog?** Then it opens beside the object it
   belongs to, or in the middle of the board if it belongs to none. A question that must be
   answered before anything else goes on, such as which of two texts to keep when a colleague
   changed the one being written, is a modal dialog in the middle, and Escape gives the answer
   that loses nothing. A remark about a field being written in, such as "Anna changed this
   text", goes in a line just above the field.

Then ask whether it can do more than one thing, depending on where it is used, what is selected or
which keys are held. If so, decide how people see which one it will be before they use it (see "Show
what will happen before it happens").

Build it from the shared components in `web/src/ui/`, so that it behaves like the others:

- `Button.svelte` is every button on the controls: an icon or a text with its tooltip. A click on it
  leaves the focus where it is, so that it does not end a text being written.
- `ChoiceRow.svelte` is a choice of one value out of a few with all of them in sight, as segments,
  swatches or loose icons. `ChoiceMenu.svelte` is the same choice behind one button. Both take a list
  of `Choice`; the lists of colours, shapes, heads and the other styles are in `styleLists.ts`.
- `ColorMenu.svelte` is the button of a colour with its palette and picker, and `ColorChoice.svelte` a
  few colours side by side with that button after them. Every choice of a colour in the bars is one of the two, and in the inspector
  `ColorPopup.svelte`.
  `PaletteAdd.svelte` and `PaletteEditor.svelte` change the board's palette, which `boardPalette.svelte.ts`
  holds for all of them.
- `Loupe.svelte` lies over the page while a colour is taken from the board. The picker opens it.
- `KeyLine.svelte` is the hint bar, with keys and what they do.
- `DropHint.svelte` is the line beside the pointer while files are dragged; `dropHint.ts` holds what it says.
- `Popup.svelte` is whatever drops from a button, such as a menu or the width. It decides whether it
  opens below or above, closes on Escape and on a press elsewhere, and moves through a menu's items
  with the arrow keys. With `floating` it lies over the page, for a button inside a panel that would
  cut it off.
- `InspectorRow.svelte` is a row of the inspector, and `InspectorPopup.svelte` the popup beside it. Which one is open is known in `Inspector.svelte` alone.
- `Dialog.svelte` is a modal dialog: its title, its opening and closing, and the answer Escape gives. An editor
  that leaves the page usable, as `SourceEditor.svelte`, is a `<dialog>` that is not modal: its keys are not the board's either.

Every control but a button that says all in its text gets a tooltip, never a `title`: `tip` on a `Button`, and `{@attach tooltip(…)}` from
`web/src/ui/tooltip.svelte.ts` on what is no button.
Something on the board that does more than its object, such as a link in a note, gets the same
tooltip through `tipAt`, with the click that does it as its key: Ctrl+click opens a link, or goes to the object on the board it leads to
(ADR-6J688RHJ), and ticks a box of a checklist (ADR-6HX080GS), so that a plain click still picks
the object.

Its icon comes from [Lucide](https://lucide.dev), the set the other standard icons come from
(ADR-6HVT2XQS): `python3 dev/lucide_icon.py name=lucide-name.svg` turns the icon's SVG from the
lucide-static package of the version named at the top of `web/src/ui/icons.ts` into one line
there. malzeit draws an icon of its own only when Lucide has none for the thing, or when
Lucide's does not read at 16 pixels or looks unlike what people draw with it, as for the
rectangle, the ellipse and the arrow. Its own are drawn to match: strokes 2 wide, large on the
24 x 24 grid, with rounded corners.

A control that fits none of these is a sign that the feature needs thought before a place.
