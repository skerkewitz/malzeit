# Proposal

## Why

Mermaid's error messages name a line, and in a plain text box that line has to be counted. A longer
source is also easier to read when keywords, names and texts have different colours (issue #203).

## What Changes

- The source editor shows a number beside each line and marks the line with the cursor.
- The line that Mermaid's error message names is marked in red.
- Keywords, names, texts, arrows and brackets have colours of their own, also in a diagram inside
  another one. A source of an unknown type is plain text with line numbers.
- The source box in the inspector stays as it is.
- Mermaid's language package joins the bundled libraries; Mermaid's licence joins the repository and
  the release zip.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mermaid-diagrams`: line numbers, marked lines and colours in the source editor.

## Impact

- `web/src/ui/`: the text box of the source editor becomes a component of its own, with one module
  for the lines and one for Mermaid's language package.
- A new dependency, `@mermaid-js/language-service`, in the version of `mermaid`.
- `LICENSE-mermaid`, `dev/package.py`, `README.md`, and a new decision record.
- The file format, the rooms and the server do not change.
