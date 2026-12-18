# ADR-6HK9Y3J5: Rooms are joined through an unguessable link and a screen name, without accounts

**Context.** The owner wants no login and no registration. The people who join are colleagues
from the same company, usually from the same team; there are no external guests.

**Decision.** A room is identified by a random UUID (version 4) in its link. Whoever knows the
link can join. On joining, a person types a screen name. There are no accounts and no
passwords.

**Alternatives.** Accounts with a login: the owner ruled them out.

**Consequences.** The link is the only key: whoever gets it can join, which suits a team but
not confidential work with outsiders. Over plain HTTP, others on the network can read the
link. Screen names are not checked, so two people can pick the same one.
