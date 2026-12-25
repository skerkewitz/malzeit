# ADR-6J3JVQRP: The fixed keys stand in one table, and the hints of an action stay with the tools

**Context.** The keys were read in six files, each with its own rules for modifiers, and written again by hand in tooltips, menus and
the README. Nobody could see all of them at once, so nothing told whether a key was free or whether a tooltip named the right one. People
had no place to look a key up.

**Decision.** Every fixed key stands once in `web/src/engine/keys.ts`: its command, the place where it works and a few words on what
it does. `keyOf` turns a press into a command for all listeners. Each listener maps exactly the commands of its place to functions, so a key without a
function does not compile, and a key that is twice at one place stops the table from loading. Tooltips, menus and the dialog Keyboard
shortcuts take keys from the table. The keys that change a running action, such as Shift while a line is drawn, stay with the
tool that reads them (ADR-6J149YDE). The dialog gives a general sentence for each held key.

**Alternatives.** A table for each place, beside its listener: closer to its code, but nobody sees all keys. A list for the dialog alone:
the least work, and wrong with the next new key. Comparing the key's place on the keyboard instead of what it types: that swaps Y and Z on
a German keyboard. One listener for the whole page: the editors have their own rules on focus and on who gets a key first.

**Consequences.** The table is in the engine, which may not import from `ui/`. Copy, cut and paste are in it for the dialog only,
because the browser sends them as events of their own. `web/tests/keyboard.test.ts` presses every key with every
combination of modifiers and compares the outcome with a recording from before the table. A key that is changed on purpose changes the recording too.
