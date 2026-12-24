# ADR-6J3HXCZ2: A run of arrow key presses is one move that ends with a pause

**Context.** The arrow keys move the selection in steps of 1 or 10 canvas units (issue #405), and a held key repeats about thirty times a
second. Something has to say when such a move is over: Ctrl+Z should take back what felt like one move, a room should not get a change for each
repeat, and an object belongs to the frame it is put down in, not to each one it passes.

**Decision.** The presses are a drag without a pointer. They change what the page shows and are recorded together when the run ends: half a
second after the last arrow key came up, at any other key but Shift, at any press of the mouse, and when the window loses the keys. A held key
never ends its run. Which frame the objects go into is decided at that end, and until then the frame they would go into is highlighted, as in
a drag. The others in a room see the steps as work in progress.

**Alternatives.** A change for each press, joined with the one before it in the history: always recorded at once, but a room gets every repeat, and an
object goes into each frame its middle passes, with a new place in the drawing order each time. Ending the run when the key comes up: ten taps would need
ten times Ctrl+Z. A pause counted from the last press: the wait before a held key repeats is up to a second on some systems and would cut one move in two.

**Consequences.** For half a second a move is on the screen and not yet in the history or the file. Whatever records something else ends the run first
(`commit` in `engine.ts`), and so does leaving the page. What arrives late, such as a pasted diagram, waits for the end of a run as for the end of a drag.
