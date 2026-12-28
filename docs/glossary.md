# The names of things in malzeit

One name for each thing, for specs, issues, the texts on the page, the docs and the code. If something
you want to talk about is not here, it has no official name yet: add it.

The section "Names that are gone" at the end lists what these things were called before.

The code's name is given only where it differs from the official one.

The pictures are screenshots labelled in malzeit. `web/e2e/glossary-pictures.spec.ts` makes them again and says how.

## Find a name by where it is

With a shape selected:

![The page with a selected shape. Labels name the main menu, the tool selection lock, the toolbar, the inspector and one of its rows, the quick bar, the selection border, a connect dot, a handle, the bottom bar, the hierarchy panel's button and the overview map.](pictures/page.png)

While an arrow is drawn, just after a file could not be opened:

![The page while an arrow is drawn from one shape to another. Labels name the tool option bar, the notice, the hint bar and a connection point.](pictures/drawing.png)

| Name | What it is | In the code |
|---|---|---|
| main menu | The menu at the top left, beside the board's name: open, save, export and the like | `MainMenu.svelte` |
| toolbar | The bar at the top with all tools | |
| tool option bar | The bar below the toolbar with the options of the active tool, or the diagram types after a click on the Mermaid button. Only the pen, the highlighter, the shape tool and the connector tool have one | `ToolRow.svelte` |
| inspector | The panel on the right with everything about the selection, or about new objects when nothing is selected | |
| quick bar | The small bar at the selection with what is changed most often | `Bar.svelte` is one bar, `QuickBar.svelte` all of them |
| selection border | The line around what is selected | |
| handle | A point on the selection that is dragged to resize or reshape it | |
| rotate handle | The round handle above the selection border that turns the selection | `rotateHandle` in `handles.ts` |
| connect dot | One of the four dots outside a selected shape or note. A click adds a connected copy, a drag draws an arrow | |
| notice | A short message at the bottom that goes by itself | |
| hint bar | The bar at the bottom centre with the keys that change what the user is doing right now. What it shows are key hints, as the switch in the main menu says | `KeyLine.svelte` |
| bottom bar | Zen Mode, zoom, the whole board, the selection and the overview map, undo and redo, grid and snapping, at the bottom left | `BottomBar.svelte`, `ZenButton.svelte` |
| overview map | The small picture of the whole board at the bottom right, with the view as a rectangle. Not a mind map, and never just "the map" where that could be meant | `OverviewMap.svelte`, `overview.ts` in the engine |
| search panel | The small panel below the main menu that finds text on the board, opened with Find on the board | `SearchPanel.svelte`, `boardSearch.ts` in the engine |
| hierarchy panel | The panel with all frames, groups and objects of the board as a tree, front first, opened with the button on the left edge. It is docked at the left or floating. What it shows is the hierarchy. Not the layers, and not a tree diagram | `HierarchyPanel.svelte`, `boardTree.ts` in the engine |
| hit | A text on the board that has what is searched for. The present hit is the one the search is at, with the stronger line around it | `Hit` in `search.ts` |

More parts of the page:

| Name | What it is | In the code |
|---|---|---|
| More menu | The menu behind the three dots of the quick bar, with every action on the selection | |
| popover | A panel beside the selection that stays open, such as Details and Grids. It can be moved and pinned | |
| pin | Keeps a quick bar or a popover open for its own objects, whatever is selected later | |
| grip | The dotted area by which a quick bar, a popover or the floating hierarchy panel is moved. Not a handle, which belongs to an object | |
| source editor | The window in which the Mermaid text of a diagram is written | |
| mind map editor | Editing a mind map's nodes directly on the board. It has no window | |
| inspector row | One line of the inspector with a property of the selection and its present value, such as Fill or Stroke. A click opens its inspector popup | `InspectorRow.svelte`, `inspectorRows.ts` |
| inspector popup | The panel at the left of the inspector with the choices of one inspector row. Not a popover, which belongs to an object and can be pinned | `InspectorPopup.svelte` |
| colour popup | The inspector popup of every colour: a few colours, those used last, all colours and the wheel. Not the palette, which is the board's colours | `ColorPopup.svelte` |
| position fields | X and Y in the inspector popup of the first row, Position and size: the top left corner of the selection, relative to the frame it is in or from the board's origin | `PlaceFields.svelte` |
| size fields | W and H below them: the width and height of the selection | `PlaceFields.svelte` |
| angle | The field below them for a single image, shape or text: how far it is turned clockwise, in degrees | `angle`, `PlaceFields.svelte` |
| proportions lock | The button beside the size fields that keeps the ratio of width and height. Its tooltip says "Keep proportions". Not the lock that protects objects, nor the tool selection lock | `keepRatio` |
| opacity | The slider and field below them: how much shows of an object or a group as a whole, in percent. A colour has an opacity of its own, set in its picker | `opacity`, `groupOpacity`, `OpacityControl.svelte` |
| viewing page | What phones and tablets show: the board, to look at only | |
| keyboard shortcuts | The dialog with all keys and what they do, which `?` opens. Not the key hints, which are the keys of the present action | `ShortcutsDialog.svelte`, with the table in `keys.ts` of the engine |
| Description and tags | The dialog with the board's description and its tags, and its item in the main menu. Saving opens it when the description is missing. Its fields are Description and Tags. Not About malzeit, which is about the program | `DescriptionDialog.svelte`, `about.ts` in the engine |
| user guide | The pages on the web that explain how to work with malzeit, opened with User guide in the main menu. "The guide" for short. Not the keyboard shortcuts, nor the help What shapes mean | `guide/` |
| Zen Mode | Only the board shows, without the controls, and the person who switched it on cannot change it. Not the viewing page, not full screen and not a presentation, which would have slides | `zen` in `App.svelte` |

## The board

| Name | What it is | Not |
|---|---|---|
| board | Everything that was drawn, with its grid, its palette, its description and its tags. It is what is saved, shared and exported | drawing, document, page |
| description | A short text that says what the board is about. Saving asks for it. An image has a description of its own, for who cannot see it | summary, comment, title. The board's name is the file's name |
| tag | One of the short words given to a board, so that its file is found again | label, topic, keyword |
| canvas | The endless grey surface the board is drawn on. Use it only for the surface, as in "pan the canvas" | |
| view | The part of the canvas the window shows, and its zoom | viewport, camera (`camera.ts` in the code) |
| object | Any one thing on the board | element, item, entity |
| selection | The objects that are selected now | |
| origin | The board's fixed point (0, 0), which places count from. It never moves | |
| grid | The board's lines, which objects snap to. One for everyone on the board | |
| layout grid | The squares, columns or rows inside a frame. The button is called Grids | grid, without "layout" |
| palette | The colours of the board, the same for everyone | |

## Objects

![One of each: pen stroke, line, arrow, shape, text, sticky note, frame, image and Mermaid diagram.](pictures/objects.png)

| Name | What it is | In the code |
|---|---|---|
| pen stroke | What the pen draws | `stroke` |
| highlighter stroke | What the highlighter draws. It mixes with what is below it. "Mark" for short | `stroke` with `highlight` |
| connector | A line or an arrow. Use it for what is true of both | `connector` |
| line | A connector without heads | |
| arrow | A connector with a head at one end or both | |
| shape | A rectangle, ellipse, diamond and so on, also one with a meaning | `shape` |
| text | Words that stand on the board by themselves. Words in another object are "the text of" that object | `text` |
| sticky note | A coloured square with text. "Note" for short, as on the toolbar | `note` |
| frame | An area with a name that holds other objects, white until it gets another fill | `frame` |
| image | A picture placed on the board | `image` |
| Mermaid diagram | A diagram drawn from Mermaid text. "Diagram" alone may also be one drawn with shapes | `mermaid` |

Close to these:

- **Picture** is the pixels an image shows; two images can show the same picture.
- **Group** is several objects that are picked and moved as one. A frame is no group: it has a name, an
  area and a look of its own, and an object goes in or out of it by being moved.
- **Link on the board** is a link in a text that leads to an object of the same board, made with Copy link. "Link" alone may also be one to a web
  address, and the room link is something else. A **dead link** leads to an object that is not on the board.
- **Legend** is an ordinary group of objects that explains the meanings used on the board.

## Connectors

![A selected curved arrow between two shapes. Labels name its start, its control point, its head and its end.](pictures/connector.png)

| Name | What it is | In the code |
|---|---|---|
| end | Where a connector starts or stops: its start and its end | |
| head | What is drawn at an end, such as an arrow head or a diamond | `HeadShape` |
| Swap heads | Gives the start of a connector the head of its end, and the end that of its start. The ends stay where they are | `swapHeads` |
| route | How it runs: straight, elbow or curve | |
| control point | A point a straight or curved connector is pulled through | `ViaPoint` |
| segment | One straight piece of an elbow | `ElbowLeg` |
| connection point | One of four points on an object's outline that ends snap to. Not a connect dot, which lies outside and draws something new | |
| word | One of the seven words offered for arrows | `ArrowWord` |

An end **sticks** to an object: it stays with it when the object moves. An end or an object **snaps** when it
jumps the last few pixels to a line or a point. Snapping is over after the release, sticking lasts.

## Shapes and style

| Name | What it is | In the code |
|---|---|---|
| kind | Which shape it is: rectangle, cylinder, polygon | `ShapeKind` |
| meaning | What a shape stands for, such as step, decision or system. Optional | |
| shadow | What makes a shape or an image look raised above the board or sunken into it: None, Raised, Sunken or Custom | `shadow.ts` |
| custom shadow | A shadow with an offset, a blur, a colour and a side of one's own. Outside it lies around the object, inside on it | `Shadow` |
| outline | The line around a shape. Part of the shape, unlike the selection border. A shape with a fill or a text can have none: the outline style None. A frame has one too, once its thin edge is changed | |
| title tab | The small box above an outer frame that its name stands in, in the colour of the frame. Hide title in the inspector takes it away | `tabColors` |
| thin edge | The grey line around a new frame, one screen pixel wide at every zoom. Thin in the popup of Outline brings it back | `isThin` |
| corner radius | How round a rectangle's corners are. "Corners" as a label | `radius` |
| corner | Of a polygon: a point that was clicked | `PolygonCorner` |
| sharp corner, smooth corner | Of a polygon: at a sharp one two sides meet at an angle, at a smooth one the outline runs through as a curve | `smooth` |
| arc | A part of an ellipse: a line without a fill, a pie piece with one, and with a hole a ring segment | `arc.ts` |
| hole | The empty middle of a filled arc, as a share of the radius | |
| gradient | A fill that goes from the first colour, which is the fill, to a second colour. Linear along a line, or radial from a centre outwards | `gradient.ts` |
| gradient line | The line on a selected shape that shows where its gradient runs, with a handle at each end | `tools/gradientLine.ts` |
| reach | How far a radial gradient goes from its centre, as a share of the shape's box | `reachOf` |
| ends | How a line looks where it has no head: Round or Flat | `LineEnds` |
| text fit | What happens when a shape's text is too long: shrink, grow or overflow | `TextFit` |
| weight | How thick the letters of a text or of the text in a shape are: Regular, Medium or Semibold. Bold is not one of them: it belongs to words, through Markdown | `TextWeight` |
| letter spacing | The room between the letters of a text or of the text in a shape, in percent of the text size. "Spacing" as a label | `letterSpacing` |
| style | Colours, widths, fonts and the like, as taken along by Copy style | |
| look | How a whole Mermaid diagram is coloured: Board, Mermaid or Plain | |
| mode | How a picture sits in its image: fill, fit or crop | `ImageFit` |

## Tools and actions

| Name | What it is | Not |
|---|---|---|
| tool | What a drag or click on the board does: Select, Lasso, Pen, Highlighter, Shape, Connector, Text, Note, Frame, Eraser, Laser pointer | mode |
| laser trail | What the laser pointer draws, "trail" for short. It fades by itself and is no object | laser stroke, laser line |
| tool selection lock | The switch at the start of the toolbar (`Q`): a tool stays active after use. `keepTool` in the code | the lock, Keep the tool |
| lock, unlock | To protect objects from changes | |
| selection box | The rectangle dragged on empty board to select what is in it | |
| lasso | The same with a freely drawn outline | |
| recognition | Turning pen strokes into clean shapes while drawing | |
| Tidy up | The same afterwards, for selected strokes | |
| align, distribute | To put objects on one line, and to space them evenly | |
| resize | To make objects larger or smaller while their line widths, corners and the text sizes in shapes stay | |
| scale | To make objects larger or smaller as a picture, with all of these, in proportion: Alt at a corner handle, or Scale… | `scale.ts` in the engine |
| equal gap | A gap between neighbours in a row or column that is as large as the one beside it. What is moved snaps to it, and a short line with the length shows in each | |
| rotate | To turn objects about their middle: Rotate right and Rotate left by 90°, the rotate handle by any angle | |
| step | What one press of an arrow key moves the selection by: 1 unit, with Shift 10. Presses that follow each other are a **run**, which is one change. Also what a key or a turn of the wheel changes a value by in a control: Shift makes every step larger | nudge |
| stop | One of the fixed widths on the track of the width control: ten for lines, and eight others for the highlighter and its strokes. Ctrl leaves the stops, for steps of 0.1 | |
| place freely | To hold Ctrl (Command on macOS) so that nothing snaps | |
| convert | To make something else of objects and leave them as they are, as in Convert to Mermaid | |

## Rooms

| Name | What it is | Not |
|---|---|---|
| room | A board that several people have open at the same time, on the server | session, meeting |
| share | To turn a board into a room | |
| room link, short link | The address of a room, and the shorter one from is.gd where the server allows it | |
| person, people | Who is in a room | user, participant, guest |
| screen name | The name a person joins with | user name, account |
| follow | To have one's own view go along with another person's | |
| coding agent | A program that takes part in a room through the `malzeit-room` tool | bot |

"User" is right in a spec, for the one person whose page is described.

## Names that are gone

`python3 dev/check_names.py`, a step of `dev/verify.py` and of CI, fails where one of the old names in quotes is still used. Whoever
replaces a name adds the old one here. Upper and lower case count. An old name that is also right somewhere, such as "the lock" for the one that keeps
an object's proportions, cannot stand in quotes in the first column.

| Old name | Problem | Name |
|---|---|---|
| "Keep the tool" | Reads as an order, and objects are locked too | tool selection lock |
| "selection's frame", "frame of the selection", "frame around the selection" | A frame is an object | selection border |
| "dots around the", "dots around a", "Dots around the" | No short name, and easily mixed up with connection points | connect dot |
| "groups of the inspector", "Groups in the inspector", "inspector's groups", "collapsed group" | A group is several objects | inspector row |
| "inspector section", "sections of the inspector", "inspector's sections", "collapsed section" | The inspector has rows now, and nothing to collapse | inspector row |
| "active tool's row", "tool's row", "pen's row", "connector's row", "row of diagram types" | No short name, and "row" is also the people's | tool option bar |
| "line with the keys", "line of keys", "line with keys" | "Line" is an object | hint bar |
