# Proposal

## Why

The names in the chooser do not say when to use which shape, and someone who gets an exported picture has
no malzeit to look it up in (issue #219).

## What Changes

- What shapes mean, in the menu at the top left, opens a dialog that explains each meaning and each word for
  arrows in a sentence, with an example, and the rule for the direction of an arrow.
- The same sentences are in the tooltips of the shapes and the words.
- Insert legend, in the menu and in the dialog, puts a legend of the meanings and words used on the board
  below its objects. It is made once and is then an ordinary group.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shape-meanings`: the help, the tooltips and the legend.
- `page-layout`: two items in the menu.
- `tool-selection`: the tooltip of a word also says what the word means.

## Impact

- `web/src/engine/`: `shapes.ts` and `arrowWords.ts` (moved from `ui/`) hold the sentences, `legend.ts` makes
  the legend and the examples; two methods on the engine.
- `web/src/ui/`: `MeaningsDialog.svelte`, `MainMenu`, `App`, `ToolRow`, `ConnectMenu`, `Bar`, `styleLists.ts`.
- No change to the file format or the server.
