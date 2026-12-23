# Design

- The tools say when they were used (`ToolContext.used`); the engine alone decides whether to go back.
- Writing counts as ended with Escape or a press on the board. When the focus moves to a control, the text
  is finished but the tool stays: going back would close a colour picker as the user clicks into it.
- Decision and alternatives: ADR-6HZZWB72.
