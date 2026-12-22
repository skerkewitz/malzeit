<script lang="ts">
  // The tools, a new diagram and live shape recognition, floating at the top centre of the
  // board, each with its key on the icon (tool-selection, mermaid-diagrams, shape-recognition
  // specs). The shape tool's button shows the kind it draws. The pen, the shape tool and the
  // connector tool have a small arrow that picks the tool; their choices are in the row below
  // (ToolRow.svelte), as are the diagram types the Mermaid button opens. Colours and widths are
  // also in the quick bar and the inspector; files in the menu at the top left, zoom, undo and
  // redo at the bottom left.
  import { COLORS, NOTE_COLORS, SHAPE_KINDS, TEXT_SIZES, TOOL_KEYS, type Engine, type EngineState, type ShapeEntry, type ToolName } from "../engine";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import RecognitionSwitch from "./RecognitionSwitch.svelte";
  import { tooltip } from "./tooltip";

  let {
    engine,
    state,
    types,
    ontypes,
    onpick,
    recognizing,
    onrecognize,
  }: {
    engine: Engine;
    state: EngineState;
    /** Whether the row of diagram types is open. */
    types: boolean;
    /** Opens or closes the row of diagram types. */
    ontypes: () => void;
    /** A tool was picked, the active one included. */
    onpick: () => void;
    recognizing: boolean;
    onrecognize: () => void;
  } = $props();

  const keyOf = Object.fromEntries(Object.entries(TOOL_KEYS).map(([key, tool]) => [tool, key.toUpperCase()]));

  /** The tools in groups: selecting, drawing, writing and arranging, erasing. */
  const groups: { name: ToolName; label: string }[][] = [
    [
      { name: "select", label: "Select" },
      { name: "lasso", label: "Lasso" },
    ],
    [
      { name: "pen", label: "Pen" },
      { name: "shape", label: "Shape" },
      { name: "arrow", label: "Connector" },
    ],
    [
      { name: "text", label: "Text" },
      { name: "note", label: "Note" },
      { name: "frame", label: "Frame" },
    ],
    [{ name: "eraser", label: "Eraser" }],
  ];

  /** The small arrows beside the tools that have a row of choices. */
  const chooserOf: Partial<Record<ToolName, string>> = { pen: "Choose the pen", shape: "Choose the shape", arrow: "Choose the connector" };
  let kindName = $derived(SHAPE_KINDS.find((k) => k.kind === state.shapeKind)?.name ?? "Shape");

  const nameIn = (list: readonly { value: string | number; name: string }[], value: string | number) => list.find((c) => c.value === value)?.name;
  /** What the tool draws next, for its tooltip: the shape, Line or Arrow, the colour and width. */
  function settingOf(name: ToolName): string | undefined {
    if (name === "shape") return kindName;
    if (name === "arrow") return state.connectorKind === "line" ? "Line" : "Arrow";
    if (name === "pen") return [nameIn(COLORS, state.color), `width ${state.width}`].filter(Boolean).join(", ");
    if (name === "text") return [nameIn(COLORS, state.color), nameIn(TEXT_SIZES, state.textSize)?.toLowerCase()].filter(Boolean).join(", ");
    if (name === "note") return nameIn(NOTE_COLORS, state.noteColor);
    return undefined;
  }

  /** The icon of a tool's button: the shape tool shows the kind it draws. */
  const iconOf = (name: ToolName, kind: ShapeEntry): IconName => (name === "shape" ? kind : name === "arrow" ? state.connectorKind : name);
  /** The tool a button stands for: the connector button for the kind last chosen. */
  const toolOf = (name: ToolName): ToolName => (name === "arrow" ? state.connectorKind : name);
  function pick(name: ToolName): void {
    engine.setTool(toolOf(name));
    onpick();
  }
  const isActive = (name: ToolName) => state.tool === name || (name === "arrow" && state.tool === "line");
  // Keeps the focus where it is, so a click on the toolbar does not end the text being written
  // through a lost focus, and Space does not press the button again.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<div class="toolbar ui-panel" role="toolbar" aria-label="Drawing tools">
  {#each groups as group, i (i)}
    {#if i > 0}<span class="divider"></span>{/if}
    {#each group as tool (tool.name)}
      <button
        type="button"
        class="tool"
        use:tooltip={{ label: tool.label, key: keyOf[toolOf(tool.name)], detail: settingOf(tool.name) }}
        aria-label={tool.label}
        aria-pressed={isActive(tool.name)}
        onmousedown={keepFocus}
        onclick={() => pick(tool.name)}
      >
        <Icon name={iconOf(tool.name, state.shapeKind)} size={18} />
        <span class="key" aria-hidden="true">{keyOf[toolOf(tool.name)]}</span>
      </button>
      {#if chooserOf[tool.name]}
        <!-- Picks the tool, whose row below then shows its choices (tool-selection spec). -->
        <button type="button" class="chooser" use:tooltip={{ label: chooserOf[tool.name] ?? "" }} aria-label={chooserOf[tool.name]} onmousedown={keepFocus} onclick={() => pick(tool.name)}>
          <Icon name="chevronDown" size={10} />
        </button>
      {/if}
    {/each}
  {/each}
  <span class="divider"></span>
  <!-- Not a tool: it opens the row of diagram types (tool-selection spec). -->
  <button type="button" class="tool" use:tooltip={{ label: "Mermaid diagram", key: "M", detail: "The key adds a flowchart" }} aria-label="Mermaid diagram" aria-pressed={types} onmousedown={keepFocus} onclick={ontypes}>
    <Icon name="mermaid" size={18} />
    <span class="key" aria-hidden="true">M</span>
  </button>
  <button type="button" class="chooser" use:tooltip={{ label: "Choose the diagram type" }} aria-label="Choose the diagram type" aria-expanded={types} onmousedown={keepFocus} onclick={ontypes}>
    <Icon name="chevronDown" size={10} />
  </button>
  <span class="divider"></span>
  <!-- Not a tool: it switches live shape recognition for the pen (shape-recognition spec). -->
  <RecognitionSwitch {recognizing} {onrecognize} />
</div>

<style>
  .toolbar {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    width: max-content;
    max-width: calc(100% - 24px);
    gap: 1px;
    padding: 4px;
  }

  button {
    position: relative;
    display: grid;
    place-items: center;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text);
    cursor: pointer;
  }

  .tool {
    width: 32px;
  }

  /* The small arrow beside the pen, the shape tool and the connector tool. */
  .chooser {
    width: 12px;
    margin-left: -1px;
    color: var(--ui-text-2);
  }

  button:hover {
    background: var(--ui-hover);
  }

  .tool[aria-pressed="true"] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  /* The key that picks the tool, small in the corner of its icon. */
  .key {
    position: absolute;
    right: 2px;
    bottom: 1px;
    color: var(--ui-text-3);
    font: var(--ui-key-font);
  }

  .tool[aria-pressed="true"] .key {
    color: var(--ui-accent);
  }

  .divider {
    width: 1px;
    height: 18px;
    margin: 0 3px;
    background: var(--ui-line);
  }
</style>
