# ADR-6J3BG09F: An export holds all that is drawn, measured by drawing it

**Context.** An export covered the box of a selection and 24 units around it. That box follows the middle of lines and
leaves out the text that runs out of a shape, so an image cut off such text and the edges of very thick lines (issue
#376). Selecting, snapping, zooming to fit and frames use the same box, and are right to.

**Decision.** The area of an export is the box around everything that is drawn: text outside a shape, the width of
lines, heads, texts of connectors, titles of frames and shadows of notes, and 24 units around that. It is found by
drawing the objects once with a painter that draws nothing and only measures (`drawnBox.ts`). The picture an agent
gets of a board (ADR-6HZYZN9P) uses the same box. Selections keep theirs.

**Alternatives.** A second box in the definition of each type of object: it says again what `draw` says, and is
wrong as soon as one of them changes alone. Making the 24 units larger for thick lines and long texts: no number is
large enough. Keeping the old area and enlarging it only where something reaches beyond its 24 units: the usual
image keeps its size, but a thick line then touches the edge of the image.

**Consequences.** An image of a shape or connector is larger than before by the width of its line, one with a note by
its shadow, and one with a frame at its top by the frame's title. A new type of object needs nothing for this: what it
draws is measured. Text is measured as the board measures it; another program that sets an SVG's text in a wider
font has the 24 units for the difference.
