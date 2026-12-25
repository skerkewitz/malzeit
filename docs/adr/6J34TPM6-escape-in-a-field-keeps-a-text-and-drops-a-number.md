# ADR-6J34TPM6: Escape in a field keeps a text and drops a number

**Context.** Escape ended the writing of a note, a text, a shape or a frame's name on the board and kept it. In the mind map
editor it threw the name of a node away, and in the fields of the inspector it did nothing (issue #393).

**Decision.** Escape leaves every field on the board and in the inspector. A text stays as typed, whether it is a note, the
name of a node or the description of an image. A number is dropped, and the field shows the old value again. Enter takes both. Dialogs,
menus and the colour picker keep their own rules. Every field of the inspector gets this from `web/src/ui/typedField.ts`.

**Alternatives.** Dropping texts too, as the mind map did: a text can be long, and one key would lose it, on the board
with no undo. Keeping numbers too: a half-typed number is a wrong value and not a part of the right one, other programs drop
it, and typing the old one again means remembering it.

**Consequences.** Whoever added a node to a mind map by mistake presses Ctrl+Z, or leaves its name empty. A new field in the
inspector uses `numberField` or `textField`.
