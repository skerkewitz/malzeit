# ADR-6J43QH7Q: The search goes through every text on the board with each letter, without an index

**Context.** The search on the board (issue #83) finds as one types, on boards of 4,000 objects, while others in the room change them. The texts are in many properties, and those formatted with
Markdown hold signs that nobody searches for.

**Decision.** Each type of object says which texts it has, as one reads them, and where they lie on the board. With each letter the search goes through all of them. The text in the form in which it is compared,
in one case and without accents, is kept with its object. An object is never changed but replaced by a new one, so nothing has to be kept in step. The hits are marks of this page on the live layer and no
selection, so nothing of a search is saved or sent.

**Alternatives.** An index of words: it has to follow every change, also those of others and of undo, and finds beginnings of words but not what is inside them. Searching the sources as typed:
"release notes" is not found when one of the words is bold. Selecting the hits: the quick bar would lie over the text at every step, and the others would see the selection.

**Consequences.** Measured with 4,000 notes that all have the words, and with a dense generated board of 4,050 objects: a letter takes at most 5.5 ms until the hits are known and the view is
set, and 22 to 28 ms until it is painted at 100%. With the whole board in sight that is 76 to 83 ms. A new type of object has to say what it reads,
or it does not compile. Words are marked only where the engine sets the text itself, so not in a Mermaid diagram.
