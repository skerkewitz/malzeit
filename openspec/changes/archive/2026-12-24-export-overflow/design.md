# Design

## Context

`exportArea` takes `boundsOf`, the box of a selection, which runs along the middle of lines. `boundsOf` also serves
selecting, handles, snapping, arranging, frames, zoom to fit, the clipboard and the legend. The canvas and the SVG are
two painters behind one interface (`painter.ts`), and each type of object draws itself through it.

## Goals / Non-Goals

**Goals:** nothing the board draws of the exported objects is cut off by the image.

**Non-Goals:** how text fits work, new settings, any other use of `boundsOf`.

## Decisions

**A third painter measures** (ADR-6J3BG09F). `drawnBox` draws the objects with a painter that keeps only how far they reach.
Text is measured with the font, size and style it is drawn with, in line boxes as `textBox` has them, so an export of a text alone keeps
its size. What is drawn within a box, as a note's text, counts only inside it.

**At least the selection's box.** A text with a width has to reach the edge of that width (see "Texts with a width in an
export"), and an object that draws less than its box still gets all of it.

**The shadow reaches 9 units**, three times its standard deviation of 3, and lies 2 further down. Beyond that nothing is seen of it.

**The agent's picture uses the same box.** The page draws it (`pictureArea`), with a margin that grows on a large board.
The tool's own `drawn.py` makes no pictures; its boxes are for overlaps and warnings, and stay.

## Risks / Trade-offs

- [Images are a few units larger than before] → Follows from counting the width of lines. The pull request says so.
- [The objects are laid out once more] → Layouts are kept per object, so the second drawing finds them.
- [An SVG's text in a program with a wider font] → The 24 units are left for it, as before.
