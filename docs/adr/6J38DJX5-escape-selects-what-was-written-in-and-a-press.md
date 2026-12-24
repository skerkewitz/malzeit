# ADR-6J38DJX5: Escape selects what was written in, and a press that ends writing does what it does anywhere

**Context.** What was selected after writing depended on how it began: a new note was, an existing one was not, and a frame stayed
selected even after a press on the empty board (issue #389). With Select, a press while a text was open only ended
writing, so choosing another object took two clicks; beside a mind map or a cropped image one was enough.

**Decision.** Escape means "done with the text, not with the object": what was written in is selected, for every kind of object and
every way of opening it, if it is still there. A press on the board ends writing and then does what it does at any other time: on the
empty board nothing is selected, on another object that one is, and a drag moves it. When the text or note tool goes back to Select after a press,
what a click there selects is selected. A tool that the user keeps stays active and selects nothing, as before. Moving the focus to
a control changes nothing about the selection.

**Alternatives.** Keep what was written in selected after a press too: a press on the empty board clears the selection everywhere else.
Let the press only end writing, and select nothing: it costs a second click on the object the user already pressed on. Let it
select but not drag: one more rule, which nothing on the board would show.

**Consequences.** Escape and then Delete, a colour or a key for the drawing order work on what was just written in. A press meant only to
end writing can move what it hits; the pointer shows that before, and Ctrl+Z takes it back. A new kind of object that is written in
tells the engine when Escape ended it (`ToolContext.written`).
