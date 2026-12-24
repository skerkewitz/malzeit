# ADR-6J3F3EKB: Zen Mode is a state of one person's page, and one button switches it on and off

**Context.** Whoever shows a board in a call wants the controls out of the way and no careless drag to change anything (issue #88). The page
for phones already only shows the board (ADR-6J0Z7ER7), but it follows the device, and nobody chooses it.

**Decision.** Zen Mode is a state of one person's page. It hides all controls and makes the board read-only for that person; the others in the room notice
nothing. `Z` or a button in the bottom left corner switches it on, and `Z`, Escape or the same button, now faint, switch it off. What is open
is ended first, as by a click beside it. It is not kept: a page always loads with its controls. Links still open with Ctrl+click, as that
changes nothing on the board.

**Alternatives.** Hiding the controls and leaving the board editable: a careless drag would still change it, with no control in sight to say so.
Read-only for the whole room: showing a board would stop the others from drawing. Remembering it: somebody would open malzeit the next day
without a control and not know why. Making the browser full screen too: F11 does that, and a window shared in a call often should not be. Presenting frame
by frame is another thing, with an order and slides (issue #407). No button in Zen Mode at all: people who do not know the key would be stuck.

**Consequences.** `App.svelte` has two reasons for a board that is only looked at, and the engine's `setViewOnly` serves both. The viewing page stays as it is, without
the button and without links. Every new control has to go away in Zen Mode, and every new editor has to end when it begins.
