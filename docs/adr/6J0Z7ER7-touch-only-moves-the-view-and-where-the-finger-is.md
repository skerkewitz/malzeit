# ADR-6J0Z7ER7: Touch only moves the view, and where the finger is the main input the page is for looking

**Context.** On a phone malzeit looked broken: the inspector covered more than half of the screen, the toolbar was cut
off, and a finger that wanted to move the board drew on it. People open a shared board on a phone to look at it,
and malzeit's drawing is made for a mouse.

**Decision.** A finger on the board pans, two fingers zoom, and touch never selects, draws, writes or opens
anything. Each press is judged by what made it, so the mouse and a pen work as before on the same device. Where the browser
says that the main input is a finger (`pointer: coarse`), malzeit shows a page for looking: the board over the
whole window, its name with "View only", and the zoom. There every press moves the view, and keys, pasting and
dropped files change nothing.

**Alternatives.** Controls for small screens and drawing with a finger: much work for something few need, and
one finger cannot both draw and pan. Asking the browser for its name: an iPad says it is a Mac. The width of the
window: a narrow window on a notebook is still used with a mouse. `any-pointer`: some phones with a stylus report a fine one.

**Consequences.** A tablet with a pen can only look, since nothing on its page chooses a tool. Drawing with a finger on
a notebook's touchscreen is gone. A finger does not show as a pointer to the others in a room. Links and check
boxes cannot be tapped. Any of these can come later, with a page made for it.
