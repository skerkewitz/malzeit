# ADR-6J4X1K7F: Scaling is a resize that also changes every length, and each type of object lists its lengths

**Context.** Resizing keeps line widths, the text sizes in shapes and corner radii, which is right for diagrams. A knob or a symbol
made of several objects does not survive it: at half the size its lines are too thick and its labels too large (issue #415).
New properties that are lengths keep coming, and a list of them in one place far from the types would be forgotten.

**Decision.**

- Resizing stays as it is. Scaling is a second operation, always in proportion, that multiplies every length by the same factor.
  Angles, shares, colours and line styles stay.
- It has two ways in: Alt held while a corner handle is dragged, about the opposite corner, and Scale… in the More menu with a
  percentage, about the middle of the selection.
- Each type of object lists in its definition, as `lengths`, the lengths that its `transform` does not scale or does not limit, each with its
  limits and its usual value. A new length is one entry there. `scale.ts` applies them and is the only code that scales.
- Each value stops at its own limit while the rest goes on. It is worked out from the state at the start of the drag.
- A frame is scaled with what it holds, unlike in resizing. An end that sticks to something outside keeps sticking.
- Corners at the largest radius mean "as round as they can be" and stay that.
- Nothing new is saved: the file format and the messages of a room do not change.

**Alternatives.**

- A switch "scale line widths" as a setting. It is out of sight when it matters, and a diagram resized with it on by mistake
  looks wrong only later.
- Stopping the whole scaling at the first value that reaches its limit. One thin line would then keep a large picture from
  getting smaller.
- Saving a scale factor with the objects. Every reader of a file, the agent's tool among them, would have to apply it.

**Consequences.** Scaling down and up again in two steps can leave other values where a limit was reached. Alt with a drag belongs to
the window manager on some Linux desktops; Scale… is the way there. The agent's tool has no command for scaling: it
would need the same lists a second time in Python.
