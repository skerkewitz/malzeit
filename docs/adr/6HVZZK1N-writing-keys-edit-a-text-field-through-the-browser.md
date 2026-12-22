# ADR-6HVZZK1N: Writing keys edit a text field through the browser's insertText command, so each is one undo step of the field

**Context.** While a Markdown note is open, Ctrl+B and Ctrl+I put bold and italic marks around
the selection, and Enter in a list item starts the next item (issue #151). Each of these
changes the text of a `<textarea>` in a way the browser does not do by itself. Ctrl+Z in an
open field is the field's own undo (`page-layout`, "Keys go into a focused text field"), and it
should take back one shortcut as one step, not the whole text and not the marks one by one.
Setting the field's `value` empties the browser's undo stack for it, and `setRangeText` changes
the text outside that stack.

**Decision.** The field selects the range to change and runs
`document.execCommand("insertText", false, text)`, or `"delete"` when nothing is inserted.
Chromium, Firefox and Safari make that one step of the field's undo and fire the `input` event
as for typing, so the note follows the text as usual. What a key does to the text is worked out
apart from the DOM (`web/src/engine/markdownKeys.ts`) and handed over as one replacement, so a
change of several lines is one step too. Where the command is missing or reports failure, the
field makes the same change with `setRangeText` and an `input` event: the key still works,
without its own undo step.

**Alternatives.** Keeping an undo history of the field in malzeit: every key press would have
to be recorded, and Ctrl+Z would then differ from the browser's undo for typed text. Setting
`value` or `setRangeText` alone: simpler, but Ctrl+Z after a shortcut would do nothing or take
back the typing before it. The `beforeinput` event with a custom input type: browsers do not
let a page add entries to the undo stack that way.

**Consequences.** `execCommand` is marked deprecated, though no browser has dropped it for text
fields and there is no replacement; if one drops it, the fallback keeps the keys working
without their undo step. Later keys of the same kind, for links (#150) or in shapes and texts
(#152), can use the same function.
