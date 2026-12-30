# ADR-6JDYXCM0: The agent's tool keeps the board as the agent last read it, and tells what others made of it since

**Context.** People draw while a coding agent thinks, so its skill told it to read the whole board before each change. That is a
long list, of which little is new (issue #541). The next question is close: whether somebody else changed an object that the agent is about to
remove (issue #524). A room sends each change with the person who made it, but keeps no list of them, and after a
lost connection it gives only the board as it is.

**Decision.** The part of the tool that stays in the room keeps the board as the agent last read it, puts the agent's own changes into it, and
notes who set each property last. What is different on the board now, others did. The agent gets the difference and not the
steps, so what came and went is not told, nor is a value that is back. Only a read of the whole board, or the answer with the changes
itself, starts anew: anything else shows a part, and the rest would never be told.

After a lost connection the difference still holds. For the part that came with the new board the tool says that it does not know who did it.

One place in the tool answers what others did to an object, and every command that needs it asks there.

**Alternatives.** The server keeps the changes, and a participant asks for those since a number: this would name the people also after a
lost connection, but the server would hold a history for one command, and an older server could not answer. A list of all changes as they came: nothing
is lost, but the agent would have to work out what holds now, which it was to be spared. Leaving the comparison to the agent, as before: costs a
whole board each time.

**Consequences.** Nothing changes in the server or in malzeit's page. The tool holds a second list of the board's objects while it is in the room, and
nothing of it after it left. What the agent sets counts as known to it, also where it wrote over a change that it had not read. This is
a different question from the one of undo, which compares with what the agent added and not with what it read (ADR-6J3C6DPN).
