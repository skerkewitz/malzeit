# ADR-6J3ZCCPQ: An agent asks one person's open tab what is selected, by the screen name, and only that person sees it

**Context.** People say "turn this note into Markdown" and mean what they have selected. The selection is known only to
their own page (issue #285). The agent had to find the note by its text or be told the start of its ID. A room has no
accounts (ADR-6HK9Y3J5), so the agent cannot know which of the people in it is its user.

**Decision.**

- A page tells its selection only when an agent asks for it. It never sends it along with the pointer.
- The question goes the way of the one for a picture (ADR-6HZYZN9P): the agent posts `selection` with the person it means, the server
  puts `tell` into the event stream of that person's page, the page posts `told` with the ids, and the server puts
  `selected` into the agent's stream. The server keeps nothing. Both kinds of question share their code and their limits.
- Nobody else is asked. When that page does not answer within 8 seconds, there is no answer.
- The agent names its user by the screen name the user gave it. When several people have that name or nobody has it,
  the tool says so and asks no page.
- That a screen name does not prove who somebody is, is accepted.
- The person whose selection was asked for sees an eye at the agent's avatar and the time in its tooltip. The others in the room
  are told neither that the agent asked nor what was selected.

**Alternatives.** Every page sends its selection all the time, as it does the pointer: the agent would know it at once, but
the server would pass on to everybody what nobody needs, and the selection is each person's own. A field `selection` in the message
`look`: a server from before this would leave the field unread and send a picture of the board; a message of its own it refuses, and the
tool can say that the server is too old. A way to pick one of two people with the same name: more to
explain than to rejoin under another name.

**Consequences.** Everyone in a room can ask for the selection of everyone else in it, and only the person asked sees that. With two people
of one name, or one person with two tabs, the agent gets nothing until one of them has another name or is closed. A page older than
this does not say that it can tell its selection and is not asked. Questions for a selection count towards the 30 a minute that a
room allowed for pictures. This amends ADR-6HYG7N48, whose agent did not know what is selected, and ADR-6HZYZN9P, whose limits were for pictures alone.
