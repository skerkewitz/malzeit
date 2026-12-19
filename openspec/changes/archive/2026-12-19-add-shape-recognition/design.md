# Design

## Context

The pen (`web/src/engine/tools/pen.ts`) builds a stroke with `StrokeBuilder`, which smooths the
pointer's positions (`smoothing.ts`), and commits it as one `add` when the button comes up. A
stroke is a flat list of points in canvas units. The shape tools (`tools/shape.ts`) make lines,
arrows, rectangles and ellipses; a line or arrow binds its ends to the target under them with
`targetAt` and `bindTo` from `connectors.ts`. Rectangles and ellipses have no rotation: they
are boxes with `x`, `y`, `w`, `h`.

Every change goes through `ctx.commit(op)`, which records it as one undo step and, in a room,
sends it as one change (ADR-6HM0645P). A patch cannot change an object's `type`, so turning a
stroke into a shape removes one object and adds another.

The `?tune` panel (`ui/TuningPanel.svelte`) let the owner settle the pen's smoothing by drawing;
its values live in `localStorage` while they are tried and became the defaults afterwards.

## Goals / Non-Goals

**Goals:**

- Recognize lines, arrows, rectangles and ellipses drawn with a mouse, quickly enough to run
  when a stroke ends, with few false hits on handwriting.
- Live recognition and Tidy up share one recognizer and the same rules.
- A recognition is an ordinary change: undo, rooms and files need nothing new.

**Non-Goals:**

- Other shapes (triangles, diamonds), rotated rectangles or ellipses: there are no objects for
  them.
- Shapes drawn in several strokes, other than an arrow's head drawn second.
- Recognizing handwriting, or straightening lines drawn with the line tool.

## Decisions

### A geometric recognizer of our own

`web/src/engine/recognize.ts` holds a pure function from a stroke's points, the zoom and the
settings to a shape or nothing. It does not touch the board, so it is tested with point lists.

1. **Too small:** a stroke whose box is smaller than a minimum size in screen pixels is never a
   shape. This keeps letters and dots as they are.
2. **Closed or open:** a stroke is closed when its ends are close compared with its length, or
   when it comes back near its start.
3. **Open strokes:** a line when no point lies further from the chord between the ends than a
   share of its length, and the stroke is not much longer than the chord (which rules out going
   back and forth). An arrow when the stroke runs straight to the point farthest from its start
   and everything after it is short compared with the shaft, stays behind that point and
   reaches out to both sides of the shaft. The shaft ends where the stroke, past 90% of that
   distance, first stops moving away from the start: the smoothing rounds the turn into the
   head, so the farthest point can lie on the way back.
4. **Closed strokes** are fitted to the box they span. A rectangle when the points lie near the
   box's outline on average, an ellipse when they lie near the ellipse in the box; either only
   when the stroke is not much longer than that outline, so a scribble is neither. A tilted box
   fits neither, because its sides cut across the box. When both fit, the one with the smaller
   error, as a share of its threshold, wins. Counting corners was the first idea; the pen's
   smoothing rounds them off, so fitting the box is the steadier test.
5. **Head strokes:** a short open stroke shaped like a V (two straight-ish sides of similar
   length, an angle within a range) is a head; it belongs to a line when its point lies near
   one of the line's ends and the V opens back along the line.

Tolerances that matter on screen (minimum size, how near a head's point must be) are in screen
pixels and divided by the zoom; the others are shares of the stroke's size.

Alternatives considered: template matching such as the $1 or $P recognizers, which compares a
stroke with stored examples: it says which shape, not where its corners are, and treats a
rotated box like a straight one, while malzeit needs boxes along the axes. A library: none
small enough does this, and a few hundred lines of geometry are easier to tune than someone
else's model.

### Settled by the prototype

The prototype showed the trigger and every tolerance in the `?tune` panel. Two triggers were
built: on release (the shape replaces the stroke when the button comes up), and on hold (holding
the pointer still at the end showed the shape while the button was down; releasing without
holding kept the stroke). The owner drew boxes, circles, lines, arrows in one and in two
strokes, and handwriting with the mouse, and settled:

- **Trigger: on release.** The hold trigger and its timer were removed.
- **Tolerances: the starting values felt right** and stay the defaults in `recognize.ts`:

| Setting | Value |
|---|---|
| Smallest shape (`minSize`) | 24 screen pixels |
| Closed when the end comes back within (`closeGap`) | 15% of the stroke's length |
| Line straightness (`straightness`) | 6% of its length |
| Rectangle error (`rectError`) | 0.12 of half its smaller side |
| Ellipse error (`ellipseError`) | 0.10 of its radius |
| Longest closed stroke (`maxLoop`) | 1.5 times its outline |
| Longest head (`headShare`) | half the shaft |
| Head drawn second, reach (`headReach`) | 24 screen pixels |
| Angle between a head's sides | 20° to 130° |

The tolerances stay in the `?tune` panel, as the pen's smoothing did, so they can be tried
again on another machine or with a touchpad. Tried on one machine with a mouse only.

### Live recognition in the pen

When the pen's stroke ends, it commits the stroke as before. If live recognition is on and the
recognizer returns a shape, the pen commits a second change: a `batch` that removes the stroke
and adds the shape at the stroke's index, with a new id, the stroke's colour and width, and,
for a line or arrow, its ends bound with `targetAt` and `bindTo` as the shape tool does (that
code moves into a helper both tools use). Two commits give the two undo steps the spec asks for,
and in a room the others get the stroke and then its replacement.

For a head drawn second, the pen remembers the id of the line it last made by recognition. The
engine forgets it on any other change the user commits or records, so "the next stroke" means
exactly that. When the next stroke is a head at one of that line's ends, the pen commits the
head stroke, then a `batch` that removes the head stroke and the line and adds an arrow in the
line's place, pointing at that end, keeping the line's bindings. Undoing that step gives back
the line and the head stroke.

### Tidy up

`engine.tidyUp(): number` recognizes every stroke of the selection in drawing order with the
current zoom, then pairs head strokes with lines of the selection (recognized ones and line
objects that were already lines), and commits everything as one `batch`. It selects the new
shapes in place of their strokes and returns how many objects it replaced; with 0 it commits
nothing and the inspector shows "No shape found" under the button for a few seconds.

### The switch

`Toolbar.svelte` gets a toggle button after the pen's, with a square-and-circle icon, the title
"Recognise shapes" and `aria-pressed`. `App.svelte` keeps the choice under
`malzeit.recognize` in `localStorage` and passes it to the engine with
`setRecognition(on)`; the engine itself keeps nothing in the browser (ADR-6HK9Y68F). There is no
key for it: the letter keys pick tools, and the switch is not one.

## Risks / Trade-offs

- [False hits: a handwritten "O" becomes an ellipse, an "l" a line] → the minimum size, live
  recognition off by default, and one Ctrl+Z gives back the stroke.
- [Mouse strokes are rougher than pen strokes, and the smoothing already rounds corners] → the
  recognizer works on the smoothed points the user sees; the corner tolerance is tuned with
  the mouse in the prototype.
- [A rectangle drawn a little tilted stays a stroke] → the side-angle tolerance is set
  generously in the prototype; a box drawn clearly tilted has no object to become.
- [In a room, the others see the stroke for a moment before the shape] → expected (spec
  "Recognition in a room"); the two changes are sent one after the other within one batch
  interval.
- [Tidy up depends on the zoom, because some tolerances are in screen pixels] → the same
  strokes give the same result at the zoom they were drawn at; a far zoomed-out view treats
  small strokes as too small, which is the safe side.
