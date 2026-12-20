# ADR-6HPH4XF4: malzeit is for sketches, and a board is built to hold nine full 4K screens

**Context.** The vision describes a replacement for MS Paint in a call. The plan for the second
version adds frames, and after it an overview map, search and a presentation mode, which all
assume boards that grow. Storage and drawing were built for a small board: the browser's copy
is the whole board in `localStorage`, written again after every change, and the canvas draws
every object on each change.

How the owner expects malzeit to be used: about half of all boards are one screen of quick
sketching that is never saved, a quarter are one screen that is saved, and about 15% spread
over three by three screens for something more complex. malzeit is not meant to replace Miro
or Figma. Designers keep their tools, and a large formal meeting is better served by Miro. It
should still never feel boxed in.

Measured on 2026-12-20 with generated boards in the built app of version 0.2.0, in a window of
3840 x 2160 pixels at 100%, in headless Chromium without a graphics card, one run each. A
typical screen has 15 shapes, 15 arrows, 20 texts, 5 notes and 60 pen strokes. A dense one has
300 strokes and 150 other objects: a screen mostly covered in handwriting.

| Board | Objects | Pen points | Size as saved | Kept by the browser | Panning, frames a second |
|---|---|---|---|---|---|
| 1 screen, typical | 115 | 12,000 | 0.45 MB | yes | 59 |
| 1 screen, dense | 450 | 75,000 | 2.8 MB | yes | 32 |
| 3 x 3 screens, typical | 1,035 | 108,000 | 4.1 MB | yes, with little room left | 54 |
| 3 x 3 screens, dense | 4,050 | 679,000 | 25 MB | no | 15 |
| 5 x 5 screens, typical | 2,875 | 302,000 | 11 MB | no | 30 |
| 10 x 10 screens, typical | 11,500 | 1,207,000 | 46 MB | no | 10 |

Pen strokes are over 95% of each board's size, and an empty area costs nothing. Chromium's
`localStorage` held 5.2 million characters, shared by the own board and the copies of up to
five rooms. A coordinate is written with up to 17 digits. Rounded to a tenth of a canvas unit,
the boards shrink to a little under 40%; with each stroke stored as a start point and steps, to
about 20%. Memory was small throughout: 165 MB for the hundred screens. A machine with a
graphics card should pan faster than these numbers.

**Decision.**

- malzeit is for sketches and quick ideas, and the vision says so. It should not box anyone
  in: a board may grow well past one screen.
- "Big" has a number: nine 4K screens full of handwriting, about 4,000 objects and 700,000 pen
  points. malzeit is measured against that size. Larger boards work and get slower.
- The next version of the file format stores strokes compactly, with fewer digits and without
  repeating what the points of a stroke share, and it gets a real migration step. The details
  are settled in that change.
- A benchmark in the repository loads boards of these sizes and reports their size, how long
  they take to open and how fast they pan.
- Nothing else is built ahead of need. Skipping objects outside the view, reusing the drawn
  picture while panning and storing fewer points per stroke wait until the benchmark or a real
  board shows the need.

**Alternatives.** A board is a sketch for one call and nothing changes: that fits three
quarters of the use, but nine typical screens already fill 4.1 MB of the 5.2 MB the browser
keeps. Building for large boards now, with the browser's copy in IndexedDB and drawing that
skips what is off screen: several days of work for boards ten times larger than any the owner
described. Dividing the board into regions or a tree, also to send only the changed regions to
the others in a room: at 4,000 objects a bounding box per object and a plain loop should do
the same for drawing (not measured), changes are already sent per object and property, and
every browser needs the whole board to save, export and zoom out. Regions pay for boards past
the target.

**Consequences.** The file format changes once more soon after the shapes change gives it a
new version. Every version written has to stay readable, so the change is cheapest before more
files exist. Writing a board in the lowest version an older malzeit reads stops working for
boards with strokes, and that change has to say what replaces it. The browser's limit of about
5 MB and the full redraw stay for now, about five times further away. `docs/vision.md` carries
the use, the target and what malzeit is not.
