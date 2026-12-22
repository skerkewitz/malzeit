# ADR-6HXYHFKM: A shape keeps its meaning beside its form, and the meaning counts only while the form is its own

**Context.** Shapes are to say what they stand for, such as a step, a decision or a system (issue
#218). A meaning sets the form, and a form changed by hand ends the meaning, so that a decision is
always a diamond. In a room the last value of each property wins on its own (ADR-6HM0645P), so two
people can change the meaning and the form of one shape at the same moment.

**Decision.** A shape stores its form as before and, beside it, `meaning`: start, step, decision,
system or store. The meaning counts only while the form is the one of that meaning. Every reader asks
`meaningOf`, which compares them, and shows a plain shape when they differ. Changing the form by hand
removes the property.

Person and document are two new kinds of shape (ADR-6HPC35GD). No plain shape has their form, so the
kind is the meaning and nothing is stored beside it.

A step has round corners and a system square ones. The list is the same on every board. The property and
the two kinds belong to file format 16.

**Alternatives.** Each meaning a kind of its own: one property, so nothing can contradict, but five
kinds would repeat the drawing, text area and corners of three others, and every rule about rectangles
would need a list of them. The meaning alone, with the form derived from it: also one property, but each
reader of a rectangle's radius or kind would have to know the meanings, in a room also for shapes that
older code wrote. Removing a meaning that does not match when it is read: browsers in one room would then
hold different objects until the next change.

**Consequences.** Drawing, export, connectors and hit testing read the form and need no change for a
meaning. A stale `meaning` can stay in a file, where it does nothing until the form matches again. A new
meaning needs its form in one table and a new file format, because malzeit refuses a meaning it does not
know. Malzeit 0.9.1 and older refuse files of format 16. Conversions to and from Mermaid can use the
meanings.
