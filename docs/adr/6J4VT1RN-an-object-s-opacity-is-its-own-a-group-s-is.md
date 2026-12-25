# ADR-6J4VT1RN: An object's opacity is its own, a group's is carried by every member

**Context.** A part of a user interface that is switched off is shown pale (issue #416). With the opacity of colours alone, every
fill, outline and text has to be changed, and they show through each other. A group should fade as one picture too, but it has no
object: it is an id in the `groups` of its members (ADR-6HTF8BQ9).

**Decision.** Every object but a frame can have `opacity`, from 0 to 1, and `groupOpacity`, which holds a value for each group it is in, by
the group's id. Both are left out at 1 and are part of file format version 20. Every member carries the group's value. Where members
differ, as after two people changed the group at once, the value of the lowest one in the drawing order that has one counts for all.
Object, group and the groups around that multiply, each drawn as one picture, and each unbroken run of a group is a picture of its own,
so the drawing order stays. An object whose parts cannot show through each other, such as a stroke, a text or a shape without a fill, gets
the opacity in its colour as it is drawn, which looks the same and costs nothing. A mark of the highlighter that nothing else of its
picture covers is drawn after the picture, because inside it the mark could not multiply with what is below the group (ADR-6J3XA533).
Ungrouping multiplies the group's value into what the group was made of.

**Alternatives.** An entry of the board for each group, as the grid has: the one place for a value, but every change of a group, copy, file
and room would have to keep entries and members in step, for one number. The value multiplied into each member: overlapping members would show
through each other, and the group's opacity could not be read back or set to 100% again. The highest or the latest value where members
differ: the highest changes when something is brought to the front, and the order of changes is not kept.

**Consequences.** Setting a group's opacity changes all its members. An object put into a group later can lack the value; it still fades,
as the group's counts. The overview map lets the parts of a faded object show through each other, as it does for see-through lines. A mark that another object of
its faded group covers does not mix with what is below the group. A picture needs a canvas of its own while it is drawn, one for each
depth. Measured back to back in the browser of the tests, without a graphics card, in a window of 1920 x 1080 with 4000 objects in view
while panning (median of five runs): 32.7 frames a second before this change and 33.6 with it when nothing is faded, and 22.8 with
100 groups of 8 objects at 40%.
