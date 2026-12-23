# Design

## Context

A Markdown block can span several lines since code blocks (ADR-6HZYVT2K). The layout of a text holds lines of
runs below each other, and panels behind them, but no grid.

## Goals / Non-Goals

**Goals:** tables as GitHub reads them, wherever Markdown works, readable in a note of the usual size.

**Non-Goals:** editing a table cell by cell, Tab from cell to cell, line breaks in a cell, tables in list items.

## Decisions

- The layout, and why the text shrinks before a word breaks: ADR-6J02JGMT.
- GitHub ends a table at an empty line or at another block. Quotes and lines across end it here too, although
  malzeit shows them as typed. A line without a pipe right below a table is a row of it.
- The grid has the text's colour at 40%, so that it fits every paper and fill.
- A converted flowchart gets the table as typed, with its pipes. Converted back, it is a table again.

## Risks / Trade-offs

- A line typed right below a table becomes a row. An empty line between them prevents that, as on GitHub.
- Many columns in a small note make its text very small. A larger note helps.
