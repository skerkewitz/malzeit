// The types of diagrams the toolbar offers, each with a short example to start from
// (tool-selection spec, "Diagram types in the tool option bar"). Every other type Mermaid knows can be typed
// or pasted.
import { STARTER_SOURCE } from "./mermaid";
import { setColors } from "./mindmapSettings";

export const DIAGRAM_TYPES: readonly { name: string; source: string }[] = [
  { name: "Flowchart", source: STARTER_SOURCE },
  { name: "Mind map", source: setColors("mindmap\n  root((Topic))", "depth") },
  { name: "Sequence", source: "sequenceDiagram\n  participant B as Browser\n  participant S as Server\n  B->>S: Request\n  S-->>B: Answer" },
  { name: "State", source: "stateDiagram-v2\n  [*] --> Open\n  Open --> Closed: close\n  Closed --> Open: reopen\n  Closed --> [*]" },
  { name: "Class", source: "classDiagram\n  class Shape {\n    +String color\n    +draw()\n  }\n  Shape <|-- Circle\n  Shape <|-- Square" },
  { name: "Entity relationship", source: "erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  ORDER ||--|{ ITEM : contains\n  CUSTOMER {\n    string name\n  }" },
];
