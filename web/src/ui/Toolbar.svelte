<script lang="ts">
  // The tools, a new diagram and live shape recognition, floating at the top centre of the
  // board, each with its key on the icon (tool-selection, mermaid-diagrams, shape-recognition
  // specs). The shape tool's button shows the kind it draws; its arrow opens the six kinds
  // (shape-tools spec, "Choose the shape"). Colours and widths are in the quick bar and the inspector; files in the menu at the
  // top left, zoom, undo and redo at the bottom left.
  import { SHAPE_KINDS, TOOL_KEYS, type Engine, type EngineState, type ShapeKind, type ToolName } from "../engine";
  import ChoiceMenu, { type Choice } from "./ChoiceMenu.svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  let {
    engine,
    state,
    ondiagram,
    recognizing,
    onrecognize,
  }: {
    engine: Engine;
    state: EngineState;
    ondiagram: () => void;
    recognizing: boolean;
    onrecognize: () => void;
  } = $props();

  const keyOf = Object.fromEntries(Object.entries(TOOL_KEYS).map(([key, tool]) => [tool, key.toUpperCase()]));

  /** The tools in groups: selecting, drawing, writing, erasing. */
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
    ],
    [{ name: "eraser", label: "Eraser" }],
  ];

  const kinds: Choice[] = SHAPE_KINDS.map((k) => ({ value: k.kind, name: k.name, icon: k.kind, ...(k.kind === "ellipse" ? { key: "O" } : {}) }));
  let kindName = $derived(SHAPE_KINDS.find((k) => k.kind === state.shapeKind)?.name ?? "Shape");

  /** The icon of a tool's button: the shape tool shows the kind it draws. */
  const iconOf = (name: ToolName, kind: ShapeKind): IconName => (name === "shape" ? kind : name === "arrow" ? state.connectorKind : name);
  /** The tool a button stands for: the connector button for the kind last chosen. */
  const toolOf = (name: ToolName): ToolName => (name === "arrow" ? state.connectorKind : name);
  const isActive = (name: ToolName) => state.tool === name || (name === "arrow" && state.tool === "line");
  const connectorKinds: Choice[] = [
    { value: "line", name: "Line", icon: "line", key: "L" },
    { value: "arrow", name: "Arrow", icon: "arrow", key: "A" },
  ];

  function pickKind(kind: string): void {
    engine.setTool("shape");
    engine.setShapeKind(kind as ShapeKind);
  }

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
        title="{tool.name === 'shape' ? kindName : tool.name === 'arrow' ? (state.connectorKind === 'line' ? 'Line' : 'Arrow') : tool.label} ({keyOf[toolOf(tool.name)]})"
        aria-label={tool.label}
        aria-pressed={isActive(tool.name)}
        onmousedown={keepFocus}
        onclick={() => engine.setTool(toolOf(tool.name))}
      >
        <Icon name={iconOf(tool.name, state.shapeKind)} size={18} />
        <span class="key" aria-hidden="true">{keyOf[toolOf(tool.name)]}</span>
      </button>
      {#if tool.name === "arrow"}
        <ChoiceMenu label="Choose the connector" title="Choose the connector" items={connectorKinds} selected={state.connectorKind} onpick={(v) => engine.setTool(v as ToolName)} triggerClass="chooser">
          {#snippet trigger()}<Icon name="chevronDown" size={10} />{/snippet}
        </ChoiceMenu>
      {/if}
      {#if tool.name === "shape"}
        <ChoiceMenu label="Choose the shape" title="Choose the shape" items={kinds} selected={state.shapeKind} onpick={pickKind} triggerClass="chooser">
          {#snippet trigger()}<Icon name="chevronDown" size={10} />{/snippet}
        </ChoiceMenu>
      {/if}
    {/each}
  {/each}
  <span class="divider"></span>
  <!-- Not a tool: it adds a diagram and opens its source (mermaid-diagrams spec). -->
  <button type="button" class="tool" title="Mermaid diagram (M)" aria-label="Mermaid diagram" onmousedown={keepFocus} onclick={ondiagram}>
    <Icon name="mermaid" size={18} />
    <span class="key" aria-hidden="true">M</span>
  </button>
  <span class="divider"></span>
  <!-- Not a tool: it switches live shape recognition for the pen (shape-recognition spec). -->
  <button
    type="button"
    class="switch"
    title="Recognise shapes while drawing with the pen"
    aria-label="Recognise shapes"
    aria-pressed={recognizing}
    onmousedown={keepFocus}
    onclick={onrecognize}
  >
    <Icon name="recognise" size={16} />
    <span class="track"><span class="knob"></span></span>
  </button>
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

  /* The arrow beside the shape tool that opens the six kinds. */
  /* The button sits in ChoiceMenu, so the scoped button rules above do not reach it. */
  :global(.toolbar .chooser) {
    display: grid;
    place-items: center;
    width: 12px;
    height: 32px;
    margin-left: -1px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text-2);
    cursor: pointer;
  }

  :global(.toolbar .chooser:hover) {
    background: var(--ui-hover);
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

  .switch {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 7px;
    color: var(--ui-text-2);
  }

  .switch[aria-pressed="true"] {
    color: var(--ui-accent);
  }

  .track {
    position: relative;
    width: 22px;
    height: 12px;
    border-radius: 6px;
    background: var(--ui-off);
    transition: background 0.12s;
  }

  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: var(--ui-raise);
    transition: left 0.12s;
  }

  .switch[aria-pressed="true"] .track {
    background: var(--ui-accent);
  }

  .switch[aria-pressed="true"] .knob {
    left: 12px;
  }

  .divider {
    width: 1px;
    height: 18px;
    margin: 0 3px;
    background: var(--ui-line);
  }
</style>
