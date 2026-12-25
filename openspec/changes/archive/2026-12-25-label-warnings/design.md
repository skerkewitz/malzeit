# Design

## Context

`advice.py` keeps one form and one box for each object. Overlaps and frames go by them; warnings of shrunk text, of text
that runs out of its shape and of connectors through a text go by the text itself.

## Goals / Non-Goals

**Goals:** no warning about the empty part of a label's box; the same warnings as before for everything that is seen.

**Non-Goals:** centred texts (issue #278); where `--free` puts new objects.

## Decisions

- The form of such a shape is the box around its lines of text, turned with the shape, as a free text has it: without the air
  above and below the letters and 5% narrower at each side, the error of the estimates (ADR-6J145SFH). Since that is the form the
  whole of `advice.py` uses, overlaps and frames follow from one change.
- It is cut to the shape's own box at the top and bottom. Text that runs out of its shape has a warning of its own, and a label
  inside a box gives none about that box.
- A shape with neither a fill nor an outline nor words is drawn with its outline after all (ADR-6J3V3P0S), so it counts whole.
  `outline_width` in `drawn.py` holds that rule.
- A gradient counts as drawn. A shadow does not: without a fill it is kept as a setting and not drawn (`object-shadows`, "Shapes
  without a fill have no shadow").
- A shape that gets a fill or an outline covers more without having moved. Its overlaps are looked at again, its text is not.

## Risks / Trade-offs

- A small object that lies in the empty part of a label's box and is partly under its words is now warned of. Before, it counted
  as lying inside the label.
