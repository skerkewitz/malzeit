// The words offered for arrows (connector-text spec, "Words for a new arrow"), in the connector
// tool's row and in the quick bar. They go onto the line as plain text. The set is fixed, so that the
// same words mean the same on every board.
import type { Example } from "./shapes";

export interface ArrowWord {
  word: string;
  /** What an arrow with it means, in one sentence without its full stop. */
  says: string;
  /** What stands at its start and at its end in the help. */
  from: Example;
  to: Example;
}

const SHOP: Example = { kind: "system", text: "Shop" };
const ORDERS: Example = { kind: "store", text: "Orders" };
const QUESTION: Example = { kind: "decision", text: "In stock?" };

export const ARROW_WORDS: readonly ArrowWord[] = [
  { word: "yes", says: "The way on when the answer is yes", from: QUESTION, to: { kind: "step", text: "Ship it" } },
  { word: "no", says: "The way on when the answer is no", from: QUESTION, to: { kind: "step", text: "Order more" } },
  { word: "calls", says: "Has what it points at do something", from: SHOP, to: { kind: "system", text: "Payment" } },
  { word: "reads", says: "Gets data from what it points at", from: SHOP, to: ORDERS },
  { word: "writes", says: "Changes data in what it points at", from: SHOP, to: ORDERS },
  { word: "sends", says: "Passes something on to what it points at", from: SHOP, to: { kind: "person", text: "Customer" } },
  { word: "depends on", says: "Does not work without what it points at", from: SHOP, to: { kind: "system", text: "Login" } },
];

/** Which way an arrow points. */
export const ARROW_RULE = "The arrow starts at whoever acts: Service reads Database";
