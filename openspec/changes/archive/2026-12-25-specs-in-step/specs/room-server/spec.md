# Spec Delta

## MODIFIED Requirements

### Requirement: A change is applied once
The server SHALL apply a change of a person at most once for as long as the room remembers its id,
also when their browser sends it again after they were out of the room. The room SHALL remember the
last 1,000 change ids of each person. Of the people who left it SHALL remember at most 10,000 over all,
and forget all ids of the person who left first when there are more.

#### Scenario: Back after a long drop
- **WHEN** the server applied Anna's move of a note, her stream and the answer to her POST were lost, she stayed away longer than the grace period, Stefan moved the note again, and Anna's browser connects again and sends her move again
- **THEN** the note stays where Stefan put it, and Anna's welcome lists her move as applied
