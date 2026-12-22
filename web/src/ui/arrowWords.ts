// The words offered for arrows (connector-text spec, "Words for a new arrow"), in the connector
// tool's row and in the quick bar. They go onto the line as plain text. The set is fixed, so that the
// same words mean the same on every board.
export const ARROW_WORDS: readonly string[] = ["yes", "no", "calls", "reads", "writes", "sends", "depends on"];

/** Which way an arrow points. */
export const ARROW_RULE = "The arrow starts at whoever acts: Service reads Database";
