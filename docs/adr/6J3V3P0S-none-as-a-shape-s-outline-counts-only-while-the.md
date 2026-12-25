# ADR-6J3V3P0S: None as a shape's outline counts only while the shape has a fill or a text

**Context.** Coloured areas, header cells and the parts of a mock-up look better without a line around them (issue #277).
A shape with neither fill nor outline nor text could not be seen or found again. Refusing such a state is not enough: in a
room one person can take the fill away while another chooses None, each change is right by itself, and the last value of
each property wins (ADR-6HM0645P).

**Decision.** `outline` takes the further value `none`, and nothing else is stored. Whether it counts is worked out when a
shape is read: with neither fill nor text the outline is solid, for drawing, hitting, connectors, the controls and exports
alike. Two functions in `shapes.ts` hold the rule: `canLackOutline` says whether something else of the shape is to be seen,
and `outlineOf` which outline it has. The controls offer None only where it would count.

The colour and the width stay in the object. The text that follows the outline's colour (ADR-6HZFWS02) keeps it, and an
outline that comes back is as it was. The lines inside a form, such as the front of a cylinder's top, belong to the outline
and go with it.

A shape with a text alone is hit at its words. Ends of connectors stick to its form as to that of any shape without a fill,
and stop at the form itself, since no line has a width there.

**Alternatives.** Bringing the outline back in the object when the last fill or text goes: it changes a property nobody
picked, and two people's changes can still meet in the wrong order. A width of 0: the width would be lost, and every reader
of it would have to know that 0 is no line. A see-through colour: the text that follows it would go as well.

**Consequences.** Giving such a shape its fill or text back hides the line again. A new shape starts without an outline only
when it starts with a fill, or the line would go with the first word typed into it. What counts as a fill is said in one
place, for the fills that come later. The file format becomes 20, the version of malzeit 0.14.0; an older malzeit does not
open such a file.
