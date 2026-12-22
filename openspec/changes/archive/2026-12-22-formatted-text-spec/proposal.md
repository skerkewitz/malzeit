# Proposal

## Why

The rules for Markdown, links and checkboxes hold for notes, shapes, texts and connectors alike. They
were written for notes and are in `sticky-notes`; `shape-text`, `text-tool` and `connector-text` point
there, or to each other, and repeat parts of them, such as the Markdown switch and the boxes in locked
objects. A general rule is specified once, in its own spec (ADR-6HPH4WQX). Tables, pictures and code
blocks in Markdown (#183, #184, #185) would add three more to `sticky-notes` (issue #238).

**No behaviour changes.** Every requirement removed here is stated, with its scenarios, in the one
that takes it over.

## What Changes

- A new capability `formatted-text` holds the thirteen general requirements of `sticky-notes`,
  worded for every object with text. "Links in a note" is called "Links in formatted text" there.
- The four requirements about the Markdown switch become two: what the switch does, and what new
  objects get, with one setting for notes and one that shapes, texts and connectors share. `sticky-notes` said that
  the switch reaches new notes only while the note tool is active; malzeit does it for selected notes
  too, as for shapes, and the new wording says so.
- What boxes in locked and grouped objects do is a requirement of its own, "Which boxes can be ticked".
- `shape-text`, `text-tool` and `connector-text` keep what is particular to them: how the text is laid
  out and fitted, a list in a centred shape as one block, a connector's box that is not ticked.
- `sticky-notes` keeps that a Markdown note is aligned left.
- `inspector` points to `formatted-text` for the switch. Its two requirements stay apart: one is about
  the note colours' section, the other also holds the text alignment and the text size.

## Capabilities

### New Capabilities

- `formatted-text`: Markdown, links and checkboxes in every object that holds text, and the keys that
  help to write them.

### Modified Capabilities

- `sticky-notes`, `shape-text`, `text-tool`, `connector-text`: the general rules move out.
- `inspector`: the switch it shows is that of `formatted-text`.

## Impact

Comments in the code that cite the moved requirements name the new spec. `formatted-text` joins the
list of specs in `openspec/config.yaml` that a new object type goes through (ADR-6HXKRWZZ). No code
that runs changes.
