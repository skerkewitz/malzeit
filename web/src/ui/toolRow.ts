// Which tool shows the tool option bar below the toolbar (tool-selection spec, "The tool option
// bar"): the pen, the highlighter, the shape tool and the connector tool, as Line or as Arrow.
import type { ToolName } from "../engine";

export type RowName = "pen" | "highlighter" | "shape" | "connector";

/** The row the tool shows, or null for a tool without one. */
export function rowOf(tool: ToolName): RowName | null {
  if (tool === "pen" || tool === "highlighter" || tool === "shape") return tool;
  if (tool === "line" || tool === "arrow") return "connector";
  return null;
}
