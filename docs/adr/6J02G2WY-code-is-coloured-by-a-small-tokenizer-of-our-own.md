# ADR-6J02G2WY: Code is coloured by a small tokenizer of our own, on a background of its own

**Context.** Code blocks (ADR-6HZYVT2K) keep the name of their language, and issue #299 asks for colours:
Gosu first, then Java, SQL, JSON, and JavaScript with TypeScript. Nothing may be loaded from outside at run
time (ADR-6HK9Y204). Notes and shapes can have any colour (ADR-6HYDD9RB), text is laid out again on every
change, and a board can come from a file or from other people, so the code in it can be anything.

**Decision.** The engine has a tokenizer of its own (`web/src/engine/codeTokens.ts`). A language is a small
table: its words, its quotes, how its comments start, and a few switches, such as annotations or regular
expressions. The tokenizer goes through the code once, word by word, and carries only an open comment or an
open text into the next line. It knows no grammar, so it can be wrong where only a grammar would tell, as
with an apostrophe between two tags in JSX; then the rest of that line has the wrong colour. No regular
expression in it can match the same text in two ways, so the time grows with the length of the code and
never faster. The words of Gosu come from the class `Keyword` in Gosu's own repository, without those that
are mostly names in code, such as `length` and `print`.

The colours are a set of seven (`web/src/engine/codeColors.ts`), taken from the source editor for Mermaid. A
test compares the two, so that code looks the same in both places, and measures the contrast: at least 4.5
to 1. A block in colours has a solid light background, on dark notes too. One set is enough that way. Code
without colours keeps the text's colour on the faint background.

Colours are worked out for the drawing and never stored. The layout asks once for each parsed block and gives
each run what it is; the painter gets the colour with the run.

**Alternatives.** highlight.js (BSD): many languages, and more exact, but a dependency in the release, regular
expressions over text that anybody can write, and Gosu would still be ours to write. The language package
of Mermaid, which the source editor uses: it knows only Mermaid. Two sets of colours, one for light and one
for dark notes: a colour in between, which a note can have as well, suits neither.

**Consequences.** A new language is a new table, mostly a list of words. Whatever else shows code can use
`colouredCode` and `CODE_COLORS`, which know nothing of notes or layouts. A person who defines a language of
their own is not supported: everyone in a room should see the same colours, so it would have to travel with
the board.
