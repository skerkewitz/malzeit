# ADR-6J64HS5H: The inspector says what the selection is, with one row for each property, and a popup beside it holds the choices

**Context.** The inspector showed every choice of every setting at once, in sections that could be collapsed: for one rectangle dozens
of buttons, swatches and fields in 240 pixels. In use it felt like a closet into which everything had been put to make the room tidy.
What an object is could not be read from it at a glance, although that is what one looks at it for most of the time. Every new
property made it worse. A mockup on a malzeit board and a clickable prototype were tried with the owner.

**Decision.** The inspector says what the selection is, and the choices come when they are asked for.

- Each property is one row: its name, a small preview and its present value, as `Outline ● #e03131`. The panel has no swatches, shapes, tracks or
  style buttons of its own.
- A click anywhere on a row opens its choices in a popup at the left of the panel. One is open at a time. It stays open while one tries things, and
  each change applies at once. It never opens a further popup: a setting that would need one gets a row of its own, as the colour of a
  shadow has.
- Every colour comes first, with a row that shows the one in use as `#rrggbb`, and one colour popup serves them all.
- None is a colour of the outline and not a style beside solid and dashed; a width of 0 means the same. In the file it stays `"outline": "none"`.
- Actions such as Align, and texts to read and write in place such as a frame's name or a diagram's source, stay in the panel below the rows.

It stays docked, 240 pixels wide, and stays the full view of the selection, and the quick bar stays the short one, as "The controls sit around the board by
how often they are used, with a quick bar at the selection" (ADR-6HP8KHFY) says.

**Alternatives.**

- Better order in the sections. The number of controls in sight stays, and it was that which crowded the panel.
- A few swatches in each colour's row. With three or four such rows the panel was restless again, and the row still had to say which colour is in use.
- A floating panel, only as tall as its rows, as in the prototype. The board, the overview map, notices and the quick bar all count with the docked one, and what
  crowded it goes either way. It can follow as a change of its own.
- The choices in a second column that is always there. It takes 256 more pixels from the board for something that is needed now and then.

**Consequences.** A change in the inspector takes one click more; the quick bar has the frequent ones at the object. A press on the board closes the popup, so while a
gradient's handle or a shape's edge is dragged, only the rows follow, and a gradient's exact numbers are not in sight until its row is opened again. A new property needs a row, a value in a few words, and a popup.
In the inspector a colour is one change for the others in a room, and one step to undo, when the pointer is let go, as its popup can stay open for minutes; the quick bar's palette still makes it one when it closes.
What a browser kept about collapsed sections is not read any more.
