// Which tool shows a row of choices below the toolbar (tool-selection spec, "A row of choices
// for the active tool"): the pen, the shape tool and the connector tool, as Line or as Arrow.
import type { ToolName } from "../engine";

export type RowName = "pen" | "shape" | "connector";

/** The row the tool shows, or null for a tool without one. */
export function rowOf(tool: ToolName): RowName | null {
  if (tool === "pen" || tool === "shape") return tool;
  if (tool === "line" || tool === "arrow") return "connector";
  return null;
}
