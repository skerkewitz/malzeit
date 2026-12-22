# ADR-6HVWHX3F: Keep proportions is one optional property of shapes, images and notes

**Context.** A square or a circle drawn with Shift is distorted by the next resize without Shift,
and so is an image such as a logo or a screenshot. Issue #171 asks that an object keep its
proportions however it is resized: by hand, by its text, in a selection of several, or by two
people in a room. Texts and Mermaid diagrams always keep theirs, by their type. Shapes hold their
kind (ADR-6HPC35GD), and since ADR-6HVT8MTV an entry of the shape chooser may stand for a kind
with a starting value, as Rounded box does for a rectangle with a radius. A room merges each
property on its own, and place and size count as one (ADR-6HM0645P).

**Decision.**

- Shapes, images and notes may hold `keepRatio: true`. Without it they do not keep their
  proportions. Any other value makes the object one malzeit does not draw, as other wrong values
  do. The property comes with format 13, which 0.7.0 raises once for the corner radius as well.
- The ratio is not stored. It is the width and height the object has when a resize starts, so
  switching the setting changes no size, and a ratio and a size can never disagree.
- A resize keeps the proportions of the whole selection when one selected object keeps its own,
  as it already does for texts and diagrams. A shape whose text grows widens in the same ratio.
- Square and Circle are entries of the chooser, not kinds: they draw a `rect` or an `ellipse`
  with equal sides and `keepRatio`. The chooser shows them for a rectangle without a radius or an
  ellipse that keeps its proportions with equal sides.
- New images have it; images in saved boards have no such property and stay as they were. New
  notes and shapes drawn with any other entry do not have it.
- The image modes Fill, Fit and Crop keep their meaning. The setting is about the box, in Crop as
  well; no mode switches it.

**Alternatives.**

- A square flag, or Square and Circle as kinds of their own: covers shapes only, and a square
  turned into a diamond would have to become something else again. Rejected in the issue.
- A stored ratio beside the size: two values that can disagree, and a room could merge a new
  ratio with an old size. Rejected.
- Keep proportions on frames and groups: not asked for now; the property can be added to frames
  later without a format change of this kind.

**Consequences.** Older boards open and behave as before. Every reader takes the property through
the type's check, so files, the clipboard, kept boards and rooms need nothing else. Two people
resizing one object in a room end with one person's size, since place and size travel as one
value. A box of other proportions than its picture needs Keep proportions switched off first.
