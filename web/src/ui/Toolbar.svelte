<script lang="ts">
  // The tools, a new diagram and live shape recognition, floating at the top centre of the
  // board, each with its key on the icon (tool-selection, mermaid-diagrams, shape-recognition
  // specs). Colours and widths are in the quick bar and the inspector; files in the menu at the
  // top left, zoom, undo and redo at the bottom left.
  import { TOOL_KEYS, type Engine, type EngineState, type ToolName } from "../engine";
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
  const groups: { name: ToolName & IconName; label: string }[][] = [
    [
      { name: "select", label: "Select" },
      { name: "lasso", label: "Lasso" },
    ],
    [
      { name: "pen", label: "Pen" },
      { name: "line", label: "Line" },
      { name: "rect", label: "Rectangle" },
      { name: "ellipse", label: "Ellipse" },
      { name: "arrow", label: "Arrow" },
    ],
    [
      { name: "text", label: "Text" },
      { name: "note", label: "Note" },
    ],
    [{ name: "eraser", label: "Eraser" }],
  ];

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
        title="{tool.label} ({keyOf[tool.name]})"
        aria-label={tool.label}
        aria-pressed={state.tool === tool.name}
        onmousedown={keepFocus}
        onclick={() => engine.setTool(tool.name)}
      >
        <Icon name={tool.name} size={18} />
        <span class="key" aria-hidden="true">{keyOf[tool.name]}</span>
      </button>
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
    font: 600 8.5px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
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
    background: #d4d4d4;
    transition: background 0.12s;
  }

  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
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
