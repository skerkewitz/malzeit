# Proposal

## Why

Issue #44 links every browser test to the scenario it proves (`dev/check_scenarios.py` lists the gaps). Three browser tests prove behaviour that a requirement states but no scenario illustrates. This change adds those scenarios; malzeit does nothing new.

## What Changes

- `board-export`, "Copy image": the scenario "Copy refused" for the sentence "If the browser refuses the copy, a message SHALL say so".
- `board-files`, "Open a file": the scenario "Open with Ctrl+O" for the key the requirement names.
- `board-files`, "Files that cannot be opened": the scenario "An object malzeit cannot draw" for the third kind of file the requirement refuses.

The requirement texts stay word for word as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-export`: one scenario added to "Copy image".
- `board-files`: one scenario added to "Open a file" and one to "Files that cannot be opened".

## Impact

No code changes. The browser tests in `web/e2e/export.spec.ts` and `web/e2e/files.spec.ts` that prove these scenarios start their titles with the new names.
