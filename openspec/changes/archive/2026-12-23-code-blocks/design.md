# Design

## Context

The Markdown reader makes one block of each typed line, and the layout knows lines of runs only
(ADR-6HVXRQRS). A code block spans several lines and has a background behind all of them.

## Goals / Non-Goals

**Goals:** a block over several lines in the reader and in the layout, which tables (#183) and colours
(#299) can build on.

**Non-Goals:** colours, tables, block quotes, fences of tildes, code by indentation alone.

## Decisions

- Blocks may span lines, and a layout has panels behind its lines (ADR-6HZYVT2K).
- Long lines wrap unless the object says otherwise (ADR-6HZZ24D6).
- The code is set at 0.85 of the text's size, since monospaced letters are wide and a note has little
  room.
- The background is that of inline code. #299 replaces it by a solid one.
- The language is not shown: a label would take a line of a small note, or cover the end of the first
  line of code.
- Tab puts in two spaces, and only between the fences. Everywhere else it leaves the field as before.

## Risks / Trade-offs

- A text that fits by shrinking wraps long code before it shrinks further, as it does with words. Code
  with long lines is easier to read in a wide note or in a text, whose lines never wrap.
- Tab no longer leaves the field while the caret is in code. Escape ends writing.
