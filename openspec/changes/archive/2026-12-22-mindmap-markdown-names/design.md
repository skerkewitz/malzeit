# Design

## Context

The mind map editor turns each action into a small edit of the source, and Mermaid draws it
(ADR-6HX1JT4X). Mermaid 13.0.0 reads Markdown in every mind map name: it draws bold, italic and
code, and makes a bullet of a dash or star at the start. It shows strike-through and headings as
typed, and `[text](address)` is a syntax error. Entities (`#42;`) work in every shape, but not
inside code, where they show as written.

## Goals / Non-Goals

**Goals:**
- A name typed in Markdown looks as it does in a note, as far as Mermaid can draw it.
- What the field shows, typed again, gives the same node.

**Non-Goals:**
- Strike-through, headings, lists and links in names.
- Keys such as Ctrl+B in the name field.

## Decisions

**The editor decides what formats, and leaves Mermaid no choice.** `mindmapNames.ts` finds the marks
that format a name by malzeit's rule. Those are written as typed, and every other star, underscore
and backtick as an entity, unless it is an underscore inside a word. Mermaid's own rule is looser: it
draws the 3 of `2*3*4` in italics. Leaving the name to Mermaid as typed was the alternative.

**The source holds entities, the field backslashes.** `\*` is written as `#42;`, the form names already
have, so there is one way to write a plain star. A name opens with a backslash only before a sign
that would format without it. A backslash is a plain sign anywhere else, so `C:\temp` needs none;
several before a mark count in pairs, as in Markdown.

**Code that entities would be needed for stays plain.** Code with brackets, quotes, `<` or `>`, an
entity, `%%` or `\n` in it cannot be written in every shape. Such a name shows its backticks.

ADR-6HXCGJQ8 records which marks count and the backslash.

## Risks / Trade-offs

- [A source written by hand may hold `a**b**c`, which Mermaid draws bold] → It is drawn so and stays
  so until the name is changed in the editor; then its stars are plain.
- [Another Mermaid version may read marks differently] → The browser tests compare what is drawn.
