// What is said after a flowchart was converted into shapes (flowchart-conversion spec, "Say what is
// different"): one message, or none when nothing is.
import type { FlowchartLosses } from "../engine";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function flowchartNotice({ nearest, oneColour, nested, leftOut }: FlowchartLosses): string | null {
  const said: string[] = [];
  if (nearest) said.push(`${count(nearest, "box", "boxes")} took the nearest shape malzeit has.`);
  if (oneColour) said.push(`${count(oneColour, "object", "objects")} now ${oneColour === 1 ? "has" : "have"} one colour for line and text.`);
  if (nested) said.push("A frame inside another one does not move with it.");
  if (leftOut.size) said.push(`Left out: ${[...leftOut].join(", ")}.`);
  return said.length ? said.join(" ") : null;
}
