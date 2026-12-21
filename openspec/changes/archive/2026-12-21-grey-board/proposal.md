# Proposal

## Why

A white board looks the same as the white panels around it, and white frames and notes do not stand
out on it (issue #157). Miro's board is a light neutral grey for that reason.

## What Changes

- The board behind everything is a light neutral grey, `#ececec`. Exports stay white or transparent,
  and files do not change.
- The board's grid lines get darker, `#dcdcdc`, so that they still show on the grey.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `canvas-navigation`: the canvas is grey.
- `layout`: the grid's lines on the grey.
- `mermaid-diagrams`: diagrams sit on the board, which is no longer white.

## Impact

`web/src/ui/global.css` and `web/src/engine/snap.ts`; no change to files, rooms or the server.
