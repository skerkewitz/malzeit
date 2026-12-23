// What an object is called where the page says what is selected (inspector spec, "What is selected").
// Each type of object names itself in its definition (objects/definition.ts); this file has how a name
// is made, and the names of Mermaid's diagrams.
import { diagramKeyword } from "./mindmapSettings";

/** A kind of object as it reads in the middle of a sentence: "sticky note", "sticky notes". */
export interface KindName {
  one: string;
  many: string;
}

export const kindName = (one: string, many = `${one}s`): KindName => ({ one, many });

/** Mermaid's types by the word that starts them, in small letters and without what follows a hyphen,
 * such as "-beta" or "-v2". A type that is not here is a "Mermaid diagram". */
const DIAGRAMS: Readonly<Record<string, string>> = {
  flowchart: "flowchart",
  graph: "flowchart",
  swimlane: "swimlane diagram",
  mindmap: "mind map",
  sequencediagram: "sequence diagram",
  classdiagram: "class diagram",
  statediagram: "state diagram",
  erdiagram: "entity relationship diagram",
  c4: "C4 diagram",
  c4context: "C4 diagram",
  c4container: "C4 diagram",
  c4component: "C4 diagram",
  c4dynamic: "C4 diagram",
  c4deployment: "C4 diagram",
  agentflow: "agent flow",
  architecture: "architecture diagram",
  block: "block diagram",
  cynefin: "Cynefin diagram",
  eventmodeling: "event model",
  gantt: "Gantt chart",
  gitgraph: "Git graph",
  ishikawa: "Ishikawa diagram",
  journey: "user journey",
  json: "JSON diagram",
  kanban: "Kanban board",
  packet: "packet diagram",
  pie: "pie chart",
  quadrantchart: "quadrant chart",
  radar: "radar chart",
  railroad: "railroad diagram",
  requirement: "requirement diagram",
  requirementdiagram: "requirement diagram",
  sankey: "Sankey diagram",
  timeline: "timeline",
  treemap: "treemap",
  treeview: "tree view",
  usecase: "use case diagram",
  venn: "Venn diagram",
  wardley: "Wardley map",
  xychart: "XY chart",
  yaml: "YAML diagram",
  zenuml: "ZenUML diagram",
};

/** The name of the diagram `source` draws; its type is read from the source, so that nothing has to wait
 * for Mermaid. */
export function diagramName(source: string): KindName {
  const word = diagramKeyword(source).split("-")[0].toLowerCase();
  const name = Object.hasOwn(DIAGRAMS, word) ? DIAGRAMS[word] : null;
  return name ? kindName(`${name} (Mermaid)`, `${name}s (Mermaid)`) : kindName("Mermaid diagram");
}
