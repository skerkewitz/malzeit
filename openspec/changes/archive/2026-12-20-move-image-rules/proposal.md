# Proposal

## Why

`drawing-style` says a line colour changes every selected object but notes and Mermaid
diagrams, which includes images, while `images` says restyling leaves images alone. The code
follows `images`. The clash arose because the images change kept its answers to the general
rules (undo, style, clipboard) in its own spec, and nobody edited the general rule. ADR-6HPH4WQX
now puts such answers into the rule's spec, and this change moves the image rules there.

## What Changes

- `drawing-style`, "Style applies to the selection", names images next to Mermaid diagrams as
  objects that keep their look, and takes over the scenario of a recoloured rectangle beside an
  image.
- `undo-history` gains "Image changes in the history", word for word from `images`, next to the
  diagram rule that already lives there.
- `clipboard` gains "Copied images keep their pictures", word for word from `images`.
  "Readable outside malzeit" says which copied objects add no line of text, images among them,
  which it left unsaid.
- `images` loses the three requirements, "Image changes in the history", "Style leaves images
  alone" and "Copied images keep their pictures". It keeps what is particular to images.
- Code comments that cite the old places point to the new ones.

Nothing malzeit does changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "Style applies to the selection" names images as keeping their look.
- `undo-history`: adds "Image changes in the history".
- `clipboard`: adds "Copied images keep their pictures"; "Readable outside malzeit" names what
  adds no line.
- `images`: removes the three requirements that moved.

## Impact

Specs only, plus comments in `web/src/engine/style.ts`, `web/src/engine/engine.ts`,
`web/src/ui/styleChoice.ts` and `web/src/ui/ImageFields.svelte` that cite the moved
requirements. No behaviour, file format or message changes. The browser tests named after the
moved scenarios stay where they are, in `web/e2e/images.spec.ts`.
