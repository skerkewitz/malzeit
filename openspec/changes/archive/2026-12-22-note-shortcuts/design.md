## Context

A note is written in a plain `<textarea>` over the canvas (`web/src/engine/tools/field.ts`),
made by the note tool. The board's own key handler ignores keys that come from a text field,
and the page's capture handler takes only Ctrl+S, Ctrl+O and Ctrl+Shift+E, so Ctrl+B, Ctrl+I
and Enter reach the field untouched. The Markdown reader is `web/src/engine/markdown.ts`
(ADR-6HVXRQRS); its pattern for a list item is the one these keys must agree with.

## Goals / Non-Goals

**Goals:** the three keys of the proposal, in Markdown notes only, each one undo step of the
field.

**Non-Goals:** renumbering the items below a new numbered item (a note shows numbers as typed);
Tab to indent an item; keys for strikethrough or code; the keys in shapes and texts, which read
no Markdown before #152.

## Decisions

- **The edit is a pure function.** `markdownKeys.ts` takes the text, the selection and the key
  and returns the range to replace, the new text for it and the new selection, or nothing when
  the key keeps its usual meaning. It knows no DOM, so unit tests cover the cases (marks inside
  and outside the selection, `***`, underscores, several lines, list markers, the empty item).
- **One undo step through the browser's insertText command.** The field selects the range to
  replace and runs `document.execCommand("insertText", …)` (or `"delete"` when the new text is
  empty). Chromium, Firefox and Safari put that on the textarea's own undo stack as one step and
  fire `input`, so the note is placed again as for typing. Setting `value` or `setRangeText`
  would empty or bypass that stack. The command is marked deprecated but has no replacement for
  text fields; where it is missing or returns false, the field falls back to `setRangeText` and
  an `input` event, which keeps the edit but not the undo step. Recorded in a new ADR.
- **The note tool decides.** `EditField` takes an option `markdownKeys: () => boolean`, asked
  on each key, so the Markdown switch flipped while a note is open takes effect at once. The
  note tool passes `() => this.current()?.markdown === true`.
- **Bold and italic agree with the reader.** Marks found are runs of `*` or `_` next to the
  selection: a run of 2 or 3 counts as bold, of 1 or 3 as italic; taking bold away removes two
  of the run, italic one. New marks are always `*`, as the reader's `***` handles both together.
- **Cmd or Ctrl.** As elsewhere in the app (`placesFreely`), either modifier counts, without Alt
  or Shift.

## Risks / Trade-offs

- [execCommand could disappear from a browser] → the fallback keeps the keys working, without
  their own undo step; a unit test covers the fallback path.
- [Ctrl+B on macOS moves the caret back in text fields] → in Markdown notes it formats instead,
  as Cmd+B does; plain notes keep it.

## Migration Plan

None: no data changes.
