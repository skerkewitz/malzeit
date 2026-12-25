<script lang="ts">
  // The tools, a new diagram and live shape recognition, floating at the top centre of the
  // board, each with its key on the icon (tool-selection, mermaid-diagrams, shape-recognition
  // specs). The shape tool's button shows the kind it draws. The pen, the highlighter, the shape tool and the
  // connector tool have a small arrow that picks the tool; their choices are in the row below
  // (ToolRow.svelte), as are the diagram types the Mermaid button opens. Colours and widths are
  // also in the quick bar and the inspector; files in the menu at the top left, zoom, undo and
  // redo at the bottom left.
  import type { Engine, EngineState, ShapeEntry, ToolName } from "../engine";
  import Button from "./Button.svelte";
  import type { IconName } from "./icons";
  import { KEYS } from "./keys";
  import { SECOND_LINE } from "./placement";
  import RecognitionSwitch from "./RecognitionSwitch.svelte";
  import { colorName, highlightColors, kindIcon, KINDS, nameOf, noteFills } from "./styleLists";

  let {
    engine,
    state,
    types,
    ontypes,
    onpick,
    recognizing,
    onrecognize,
    x,
    second,
    width = $bindable(0),
  }: {
    engine: Engine;
    state: EngineState;
    /** Whether the diagram types are open. */
    types: boolean;
    /** Opens or closes the diagram types. */
    ontypes: () => void;
    /** A tool was picked, the active one included. */
    onpick: () => void;
    recognizing: boolean;
    onrecognize: () => void;
    /** Its left side on the board, and whether it is on the second line (`topPlace`). */
    x: number;
    second: boolean;
    /** Its width, for its place. */
    width?: number;
  } = $props();

  /** The tools in groups: selecting, drawing, writing and arranging, erasing and pointing. */
  const groups: { name: ToolName; label: string }[][] = [
    [
      { name: "select", label: "Select" },
      { name: "lasso", label: "Lasso" },
    ],
    [
      { name: "pen", label: "Pen" },
      { name: "highlighter", label: "Highlighter" },
      { name: "shape", label: "Shape" },
      { name: "arrow", label: "Connector" },
    ],
    [
      { name: "text", label: "Text" },
      { name: "note", label: "Note" },
      { name: "frame", label: "Frame" },
    ],
    [
      { name: "eraser", label: "Eraser" },
      { name: "laser", label: "Laser pointer" },
    ],
  ];

  /** The small arrows beside the tools that have a row of choices. */
  const chooserOf: Partial<Record<ToolName, string>> = { pen: "Choose the pen", highlighter: "Choose the highlighter", shape: "Choose the shape", arrow: "Choose the connector" };
  /** What the tool draws next, for its tooltip: the shape, Line or Arrow, the colour and width. */
  function settingOf(name: ToolName): string | undefined {
    if (name === "shape") return nameOf(KINDS, state.shapeKind);
    if (name === "arrow") return state.connectorKind === "line" ? "Line" : "Arrow";
    if (name === "pen") return [colorName(state.color), `width ${state.width}`].filter(Boolean).join(", ");
    if (name === "highlighter") return [colorName(state.highlightColor, highlightColors()), `width ${state.highlightWidth}`].join(", ");
    if (name === "text") return [colorName(state.color), `size ${state.textSize}`].filter(Boolean).join(", ");
    if (name === "laser") return "Its trail fades by itself and is never on the board";
    if (name === "note") return colorName(state.noteColor, noteFills());
    return undefined;
  }

  /** The icon of a tool's button: the shape tool shows the kind it draws. */
  const iconOf = (name: ToolName, kind: ShapeEntry): IconName => (name === "shape" ? kindIcon(kind) : name === "arrow" ? state.connectorKind : name);
  /** The tool a button stands for: the connector button for the kind last chosen. */
  const toolOf = (name: ToolName): ToolName => (name === "arrow" ? state.connectorKind : name);
  function pick(name: ToolName): void {
    engine.setTool(toolOf(name));
    onpick();
  }
  const isActive = (name: ToolName) => state.tool === name || (name === "arrow" && state.tool === "line");
</script>

<div class="toolbar ui-panel" role="toolbar" aria-label="Drawing tools" style:left="{x}px" style:top="{10 + (second ? SECOND_LINE : 0)}px" bind:offsetWidth={width}>
  <!-- Not a tool: whether the others stay active after use (tool-selection spec, "Tool selection lock"). -->
  <Button
    class="keep"
    tip={{ label: "Tool selection lock", key: KEYS.keepTool, detail: state.keepTool ? "On: a tool stays until you pick another" : "Off: back to Select after each object. Pen, highlighter, eraser and laser pointer always stay" }}
    icon={state.keepTool ? "lock" : "unlock"}
    iconSize={18}
    aria-pressed={state.keepTool}
    onclick={() => engine.setKeepTool(!state.keepTool)}
  >
    <span class="key" aria-hidden="true">{KEYS.keepTool}</span>
  </Button>
  <span class="divider"></span>
  {#each groups as group, i (i)}
    {#if i > 0}<span class="divider"></span>{/if}
    {#each group as tool (tool.name)}
      <Button
        class="tool"
        tip={{ label: tool.label, key: KEYS[toolOf(tool.name)], detail: settingOf(tool.name) }}
        icon={iconOf(tool.name, state.shapeKind)}
        iconSize={18}
        aria-pressed={isActive(tool.name)}
        onclick={() => pick(tool.name)}
      >
        <span class="key" aria-hidden="true">{KEYS[toolOf(tool.name)]}</span>
      </Button>
      {#if chooserOf[tool.name]}
        <!-- Picks the tool, whose row below then shows its choices (tool-selection spec). -->
        <Button class="chooser" tip={{ label: chooserOf[tool.name] ?? "" }} icon="chevronDown" iconSize={10} onclick={() => pick(tool.name)} />
      {/if}
    {/each}
  {/each}
  <span class="divider"></span>
  <!-- Not a tool: it opens the diagram types (tool-selection spec). -->
  <Button class="tool" tip={{ label: "Mermaid diagram", key: KEYS.diagram, detail: "The key adds a flowchart" }} icon="mermaid" iconSize={18} aria-pressed={types} onclick={ontypes}>
    <span class="key" aria-hidden="true">{KEYS.diagram}</span>
  </Button>
  <Button class="chooser" tip={{ label: "Choose the diagram type" }} icon="chevronDown" iconSize={10} aria-expanded={types} onclick={ontypes} />
  <span class="divider"></span>
  <!-- Not a tool: it switches live shape recognition for the pen (shape-recognition spec). -->
  <RecognitionSwitch {recognizing} {onrecognize} />
</div>

<style>
  .toolbar {
    position: absolute;
    display: flex;
    align-items: center;
    width: max-content;
    max-width: calc(100% - 24px);
    gap: 1px;
    padding: 4px;
  }

  .toolbar :global(:is(.tool, .keep, .chooser)) {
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

  .toolbar :global(:is(.tool, .keep)) {
    width: 32px;
  }

  /* The small arrow beside the pen, the highlighter, the shape tool and the connector tool. */
  .toolbar :global(.chooser) {
    width: 12px;
    margin-left: -1px;
    color: var(--ui-text-2);
  }

  .toolbar :global(:is(.tool, .keep, .chooser):hover) {
    background: var(--ui-hover);
  }

  .toolbar :global(:is(.tool, .keep)[aria-pressed="true"]) {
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

  :global(:is(.tool, .keep)[aria-pressed="true"]) .key {
    color: var(--ui-accent);
  }

  .divider {
    width: 1px;
    height: 18px;
    margin: 0 3px;
    background: var(--ui-line);
  }
</style>
