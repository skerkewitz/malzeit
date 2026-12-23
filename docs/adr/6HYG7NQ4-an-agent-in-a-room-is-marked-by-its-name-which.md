# ADR-6HYG7NQ4: An agent in a room is marked by its name, which ends in (AI)

**Context.** When a coding agent is in a room (ADR-6HYG7N48), the others should know it: what stands on the board is
read by a model, and a change that appears is not a colleague's. A room knows people only by the name they
type (ADR-6HK9Y3J5).

**Decision.** The agent's tool ends every name with " (AI)", as in "Claude (AI)", and there is no option to leave it out.
The name is what every malzeit shows, in the row of people and beside the pointer.

**Alternatives.** A field of its own in the messages: the app could show a symbol and treat agents differently,
but server, messages and app would change, and a malzeit without the change would show nothing. Leaving
it to the agent's user: then it would be forgotten.

**Consequences.** Nothing changes in the server or the app. The mark is a convention and no protection: another
program can join under any name, as a person can. If malzeit is to treat agents differently one day, a field can be added.
