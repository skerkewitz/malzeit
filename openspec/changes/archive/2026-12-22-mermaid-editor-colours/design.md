# Design

## Context

The source editor is a dialog with a text box. The page runs without a secure context and under a
policy that forbids inline styles (ADR-6HR8ZMTT), and nothing is loaded from outside
(ADR-6HK9Y204). Suggestions (#193) will build on the same choice.

## Goals / Non-Goals

**Goals:**
- Numbers and colours without giving up what the browser's text box does by itself.
- A page that loads nothing more until the source editor opens.

**Non-Goals:**
- Suggestions, explanations, folding, search, a dark theme.
- Numbers or colours in the inspector.

## Decisions

**A layer behind the text box, with Mermaid's language package.** ADR-6HXBGJKS has the measurements
and the alternatives.

**The box around both scrolls, not the text box.** Text box and layer lie in one grid cell that is
as tall as the layer. Nothing has to be copied from one's scroll position to the other's. The
browser scrolls to the cursor before the layer has grown by a new line, so the editor brings the
cursor's line into sight itself.

**Long lines wrap, as before.** Each line of the layer is a block with its number at its first row.

**Languages load by what the source says.** The package's own rules for a diagram's first line are
asked for every line, which also finds a diagram inside another one. A line that only looks like one
costs a small file.

**The error's line comes from Mermaid's message.** It starts with "Error at line". The mark can
therefore never disagree with the text below it.

## Risks / Trade-offs

- [Layer and text box could break a line at different places] → One style rule for both, and a
  browser test that clicks a word in a wrapped line and compares where the cursor lands.
- [An input method underlines its unfinished word in the text's colour, which is transparent] →
  While it is at work, the text box shows its own letters and the layer hides its own.
- [The parser runs at each key] → With a source of 45 000 characters, close to the limit, a key takes about 40 ms from press to drawn page; usual sources take a few.
