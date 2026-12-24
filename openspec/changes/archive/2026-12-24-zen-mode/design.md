# Design

## Context

The viewing page for phones (ADR-6J0Z7ER7) already has the engine's `setViewOnly()`: a press pans, and keys and pasting
do nothing. `App.svelte` switches it by the main input and takes the controls off the page.

## Goals / Non-Goals

**Goals:** only the board is left, nothing on it can be changed by accident, and everybody finds the way back.

**Non-Goals:** slides, a laser pointer, full screen, a change of the viewing page.

## Decisions

**Two reasons to look, one switch in the engine.** `App.svelte` calls the board looked at when the main input is a finger or Zen Mode is on.
`setViewOnly` gets a second argument for opening links by Ctrl+click, because the viewing page does not do that and stays as it is.

**A click on a link opens it, a drag pans.** Both start with the same press, so the pan remembers the link under it and opens it at the
release, when the pointer has not moved further than a click may.

**The controls leave the page, except the pins.** A toolbar or inspector that is made again looks as before, since its state is in the engine, in
`App.svelte` or in the browser's storage. The pinned bars and popovers have their places only in `QuickBar.svelte`, so that stays and shows nothing.

**One button in one place.** The button that switches Zen Mode on becomes the one that leaves it: the pointer and the focus are on it
already. It stands left of the zoom, in the corner, so that nothing floats alone in the middle of the edge. It has no tooltip in Zen Mode, but grows to show
its words when pointed at. See ADR-6J3F3EKB.

**The keys are the page's.** `Z` and Escape are handled in `App.svelte`, after fields and editors had the key, as the state is the page's and not the engine's.

**Ending what is open comes first.** The focused field is left, the mind map editor records its edits (its own queue, as for Undo), then the
engine finishes writing. A question about two versions of a text is raised in that moment; Zen Mode then begins with the answer.

**Notices show.** In Zen Mode the person does nothing that could cause one, so what comes is about the room or the browser's storage, and they should know.

## Risks / Trade-offs

- [`Z` pressed by accident hides everything] → The same key brings it back, and Escape and the button do too.
- [A faint button is overlooked] → It is where Zen Mode was switched on, and Escape is what people try first.
