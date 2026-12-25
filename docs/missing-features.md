# What malzeit is missing

malzeit was meant as a hybrid of Miro, Figma and an endless-canvas sketch tool. This page
compares version 0.2.0 (December 2026) with Miro, Figma (FigJam for whiteboarding, Figma Design
for UI design) and Excalidraw, the closest browser-based sketch tool, and says which of the
missing features malzeit should get and when. The plan that follows from it is the second
version in `docs/vision.md`.

## Comparison

For malzeit, "Yes" means the behaviour is specified in `openspec/specs/`. The other columns come
from the products' feature pages and general knowledge of them; the FigJam column is the least
certain.

### Drawing

| Feature | Miro | FigJam / Figma | Excalidraw | malzeit |
|---|---|---|---|---|
| Pen ready at once, smoothed | Pen, behind a tool | Marker | Yes | **Yes, pen ready on load** |
| Shapes | Hundreds | Many | Rectangle, diamond, ellipse, line, arrow, plus libraries | Rectangle, ellipse, diamond, rounded box, cylinder, cloud, line, arrow, and Square and Circle as presets; eight further flowchart shapes (hexagon, parallelograms, trapezoids, double-sided box, double circle, notched flag); polygons with corners set by clicks and moved by handles; seven shapes with a meaning, person and document among them, with a help dialog and a legend to insert; rectangles take any corner radius, for all corners or each; shapes, images and notes can keep their proportions |
| Fill, dashed lines, opacity | Yes | Yes | Yes, plus a hand-drawn look | Any colour with any opacity for lines, fills, notes and the text in shapes, from the board's own palette, a picker or the board itself with a loupe; dashed and dotted outlines and connectors, widths from 0.5 to 50 with ten stops. |
| Text inside shapes | Yes | Yes | Yes | Yes: shrinks to fit, grows the shape or runs out |
| Arrows that stick to shapes | Yes | Yes | Yes | Yes, anywhere on them, and snapping to the middles of their sides and their centre, the nearest of all objects, also for lines recognised from the pen; the line stops at the outline, or with Ctrl at the exact place inside, such as a button in a screenshot; to frames at their edge |
| Next shape from the selected one | Yes, dots around it | Yes | Yes, with Ctrl and an arrow key | Yes: dots around a shape or note, a click for a connected copy, a drag to another object or a menu of what to add, also while writing; no key for it |
| Text that wraps at a width | Yes | Yes | Yes | Yes: a text without a width is as wide as its longest line; dragging a side gives it one (ADR-6J0Y5C5V) |
| Text sizes | Yes | Yes, five or a typed number | Yes, four | Yes: 16, 24, 36, 64 and 96, or any typed from 4 to 400, for texts, shapes and connectors |
| Fonts | Yes, many | Yes, a few | Yes, a few, hand-drawn ones among them | Yes, four that come with malzeit: sans, serif, mono and handwritten; also Greek and Cyrillic. No fonts of one's own |
| Text on connectors | Yes | Yes | Yes | Yes: one on the line, which can be dragged along it, and one at each end; with Markdown. Seven words are offered for a new arrow (ADR-6HXDHHVG) |
| Bent or curved connectors | Yes | Yes | Yes | Yes: straight, elbow or curved, with nine heads; straight and curved run through control points added by dragging a segment's handle, elbows go round the two objects they connect by themselves, and round other things by dragging their segments |
| Shape recognition | Yes | Not known | No | **Yes: live, and tidy-up afterwards** |
| Eraser | Yes | Yes | Yes | Yes, whole objects |
| Keys that change the present action, shown while it goes on | Not known | Not known | Yes, a line of hints | Yes: a line at the bottom centre with only the keys that do something then, the held one highlighted; can be switched off |
| An overview of all keys | Yes | Yes | Yes, with `?` | Yes, with `?` or in the menu; it lists the keys of the mind map and source editors too |
| Mermaid | Through apps or AI | Through plugins | One-way conversion into shapes | **Live block, source stays editable** |
| Sticky notes | Yes | Yes | No real notes | Yes, with Markdown: bold, italic, strikethrough, code, code blocks, tables, headings, lists and checklists, and keys for bold, italic and the next list item while writing |
| Pasted pictures | Yes | Yes | Yes | Yes: Fill, Fit and Crop, cropped on the board |
| Embeds (video, web pages, PDF) | Yes | Some | Some | No |

### Organising the board

| Feature | Miro | FigJam / Figma | Excalidraw | malzeit |
|---|---|---|---|---|
| Frames or sections | Yes | Yes | Yes | Yes: hold what is put in them, each with its own layout grids of squares, columns and rows, as in Figma, and frames in frames; no constraints |
| Group, lock, bring to front or back | Yes | Yes | Yes | Yes: groups within groups, locks, front, back and one step past what overlaps |
| Align, distribute, snap, grid | Yes | Yes | Yes | Yes: snaps to edges and middles while moving, resizing and drawing, and to a grid in three sizes that belongs to the board; not yet to equal gaps |
| Moving with the arrow keys | Yes, further with Shift | Yes, by 1 and with Shift by 10; both can be changed | Not known | Yes: by 1 and with Shift by 10, without snapping; the steps cannot be changed |
| Templates or libraries | 7,000+ | Many | Community libraries | No |
| Search on the board | Yes | Yes | Yes | No |
| Selection, undo, copy and paste | Yes | Yes | Yes | Yes, with per-person undo in rooms, and a command that selects everything connected to the selection |

### Working together

| Feature | Miro | FigJam / Figma | Excalidraw | malzeit |
|---|---|---|---|---|
| Live editing together | Yes | Yes | Yes | Yes; the others see who is writing in a text, and a second writer is asked before replacing it, without typing together in one text |
| Pointers, following a person | Yes | Yes | Yes, plus a laser tool | Yes |
| Joining | Account | Account | Link | Link and screen name |
| Comments | Yes | Yes | Paid plan | No |
| Voting, timer, stamps | Yes | Yes | No | No |
| Showing only the board, without controls | Not known | Not known | Yes, zen mode and view mode | Yes: Zen Mode, one key, read-only for the person who switches it on |
| Presentation from frames | Yes | Separate product | Paid plan | No |
| Version history | Yes | Yes | Paid plan | Files only; undo lasts for the page visit |
| AI | A lot | Yes | Text to diagram | None built in; a coding agent can join a room (0.11.0) |

### Files and running it

| Feature | Miro | FigJam / Figma | Excalidraw | malzeit |
|---|---|---|---|---|
| Export | PNG, PDF | PNG, SVG, PDF | PNG, SVG with the board inside | PNG, SVG, copy as image |
| Open file format | No | No | JSON | JSON |
| Runs without the internet | No | No | Self-hosting needs Node and a collaboration server | **Zip and Python, contacts nothing unless told to** |
| Phone and touch | Apps | View only | Works | View only; fingers pan and zoom |

### UI design (Figma's area)

| Feature | Miro | FigJam / Figma | Excalidraw | malzeit |
|---|---|---|---|---|
| Low-fidelity wireframe pieces (window, button, input) | Wireframe library | Templates and widgets | Community libraries | No |
| Vector paths, boolean operations | No | Yes | No | No |
| Components, variants, auto layout, constraints | No | Yes | No | No |
| Clickable prototypes | Basic | Yes | No | No |
| Hand-off to developers (measurements, CSS) | No | Yes | No | No |

## What malzeit should get

**Next** is the second version. **Later** is wanted, after it. **Unclear** needs an idea of how
it would work before it can be planned. **Good for now** works, could be better, and waits.

### Next

Nothing is left: everything planned for the second version is built.

### Later

| Feature | Notes |
|---|---|
| Libraries | Shape libraries with wireframe pieces (window, button, input), BPMN and architecture shapes. Could be a killer feature. One mechanism covers all of them, so BPMN does not go into the core. It needs the shapes and grouping of the second version, which are built. |
| Formatted text | Markdown in sticky notes, shapes, texts and on connectors is built, with a switch per object between Markdown and plain text, on a text layout of its own (ADR-6HVXRQRS), with code blocks whose long lines wrap or are cut off (ADR-6HZZ24D6), in colours for Gosu, Java, SQL, JSON, JavaScript and TypeScript (ADR-6J02G2WY), with tables as on GitHub (ADR-6J02JGMT), with Ctrl+B, Ctrl+I and Enter in lists to help while writing (ADR-6HVZZK1N). Links open on Ctrl+click, for `http`, `https` and `mailto` addresses only (ADR-6HWPPGJK). A shape's text is centred or aligned left (ADR-6HWXVPPZ). Ctrl+click also ticks a box of a checklist, in notes, shapes, texts (ADR-6HXAY505) and the texts of connectors (ADR-6J37YK5G) alike, and two people can tick different boxes at once (ADR-6HX080GS). Embedding videos, web pages or PDFs is not wanted: a link keeps the file small. |
| Search | Proposal: search all text on the board (notes, texts, text in shapes, Mermaid sources, image names) and step through the hits, the view moving to each one. |
| Comments | Would be nice. People in a call can talk, and a sticky note does much of the job, so it is not urgent. How it should work is open. |
| Voting, timer, stamps | Nice to have. |
| Drawing with touch | Fingers pan and zoom, and phones and tablets show a page for looking only (ADR-6J0Z7ER7). Drawing with a pen on a tablet, selecting with a finger and tapping links are left (issue #86). Owners of a tablet will rate it higher. |
| Overview map | A small map of the whole board in a corner, showing where the view is, to jump across a large board. Came up while trying the interface prototypes. |
| Presentation mode | Came up again while trying the interface prototypes: step through parts of the board full screen. Probably built on frames, which are there now (issue #407). Zen Mode, which hides the controls and makes the board read-only, is built (ADR-6J3F3EKB). |
| Customisable toolbar | Choosing which tools the toolbar shows and in what order. Came up while trying the interface prototypes; `docs/ui-philosophy.md` says where controls go meanwhile. |

### Good for now

| Feature | Notes |
|---|---|
| Shape recognition | Works for lines, arrows, lines with corners, rectangles and ellipses, but not yet for the newer shapes (diamond, cylinder, cloud, rounded box). It can learn them later (issue #94). |
| Mermaid | All diagram types work and the source stays editable, in an editor with line numbers and colours, which a click on a part of the diagram takes to its place in the source, and which suggests keywords, arrows and names, though nothing inside a diagram that stands in another one. A whole diagram takes one of three looks (ADR-6J002XBZ); a single part is coloured with style lines in the source, for which there are no controls outside mind maps. Mind maps are edited on the board, node by node. Text is the quicker way for most other types; #95 lists those that may get such an editor later. A flowchart gets none: Convert to shapes adds it as shapes and connectors beside the diagram, edited like everything else on the board (ADR-6HYGENM0); Convert to Mermaid makes a flowchart of any shapes and connectors (ADR-6HYGAVFX); neither has an editor of its own (ADR-6HX9EB3K). |
| AI | A coding agent joins a room through a command-line tool, reads the board and draws on it, in frames too, which it moves with what they hold (ADR-6J13PW9N); malzeit holds no AI, which would need an outside service (ADR-6HYG7N48). It sees a picture of the board while somebody has the room open in a browser (ADR-6HZYZN9P), and without one an estimate of how large texts are and warnings of what probably looks wrong (ADR-6J145SFH), but not what is selected, and is asked in its own window, not on the board. |

### Unclear

| Feature | Notes |
|---|---|
| Saving to the file automatically | The browser already keeps the board and brings it back. Writing to the `.malzeit` file needs the File System Access API, which only Chrome and Edge have, and only in a secure context: at `localhost`, not at a colleague's network address. |
| Components, variants, auto layout | Possibly, but what it would mean for malzeit needs specifying first. |

### Not planned

| Feature | Why |
|---|---|
| Several versions of a board | Out of scope. |
| Pen tool for Bezier paths, boolean operations | Curves come with connectors and shapes, and polygons have straight sides; a Bezier pen is slow with a mouse. |
| Clickable prototypes | malzeit is a quick tool for sketching ideas, brainstorming and explaining things to colleagues. People who design user interfaces for a living use Figma. |
| Hand-off to developers | Rather a job for AI, and probably not malzeit's. |

## Order

The second version builds on itself, so the order matters:

1. Shapes, text in shapes and connectors. All three change what an object on the board can be,
   and the file format with it. All three are built.
2. Group, lock, bring to front or back. Built.
3. Align, distribute, snap and grid. Built.
4. Frames, which hold other objects. Built.

Libraries come after that, because a library piece is a group of shapes.

## Sources

- [Miro features](https://miro.com/features)
- [The Miro recap: top 25 updates of 2025](https://miro.com/blog/2025-recap/)
- [Figma: what's new](https://www.figma.com/whats-new/)
- [FigJam is now your coding agent's whiteboard too](https://www.figma.com/blog/figjam-your-coding-agents-whiteboard/)
- [FigJam adds agent-driven planning and MCP diagramming tools](https://alternativeto.net/news/2026/4/figjam-adds-agent-driven-planning-and-new-mcp-diagramming-tools/)
- [Excalidraw on GitHub](https://github.com/excalidraw/excalidraw/)
- [Excalidraw source tour](https://pyshine.com/Excalidraw-Virtual-Whiteboard-Source-Tour/)
