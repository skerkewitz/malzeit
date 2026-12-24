# Design

## Context

See proposal.md, "Why". The engine handles one pointer at a time (`onPointerDown` in `engine.ts`) and does not ask what kind it
is; a second finger is ignored. `App.svelte` places the board beside the inspector, which is 240 pixels wide or more at
every window size. Joining a room already fits all of its board into the view.

An emulated phone (390 x 664) and tablet (768 x 1024) both answer `(pointer: coarse)`.

## Goals / Non-Goals

**Goals:** two rules that are easy to say. A finger moves the view. Where the finger is the main input, malzeit is for looking.

**Non-Goals:** drawing or selecting with a finger, a toolbar for small screens, links and check boxes by tapping.
Issue #86 stays open for them.

## Decisions

**Each press is judged by itself.** `pointerType` of a pointer event says `touch`, `pen` or `mouse`. It is right at the
moment it matters, also on a notebook with a touchscreen. The alternative, one decision for the whole page, would take the
finger or the mouse away from such a notebook.

**The page follows `(pointer: coarse)`.** It names the main input, works without a secure context, and tells when it
changes. Not used: the browser's name for itself, as an iPad says it is a Mac; `any-pointer`, as some phones with a stylus also
report a fine pointer; the width of the window, as a narrow window on a notebook is still used with a mouse.

**The engine has a switch for viewing.** `setViewOnly(on)` turns every press into a pan and the changing keys and pasting off. Hiding the
controls alone would leave the keys and the clipboard. What the room sends goes on as before. Dropped files are handled in `App.svelte`, which asks the same switch.

**Two fingers are maths in `camera.ts`.** From where the two fingers were and are, a function gives the next view: the
zoom from the distances, the place from the midpoints. It is tested without a browser.

**A new decision record** says that touch moves the view and never changes the board.

## Risks / Trade-offs

- [A tablet with a pen can no longer draw] → Accepted: without the toolbar there is no way to choose anything. A later change can bring a page for it.
- [Somebody draws with a finger on a touchscreen notebook today] → They lose that. The release text says so.
- [A room's link on a tablet cannot be shared from malzeit] → The browser's own share works, as the link is the page's address.
- [Emulation differs from real devices] → Before the merge, the board is opened on a real phone.

## Migration Plan

None: no stored data changes.
