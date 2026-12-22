<script lang="ts">
  // The row of choices hanging below the toolbar while the pen, the shape tool or the connector
  // tool is active (tool-selection spec, "A row of choices for the active tool"): the six shapes;
  // Line, Arrow and the routes of new connectors; the pen's colours, widths (as in the quick bar) and
  // the recognition switch. The Mermaid button opens a row of diagram types in its place. Its buttons call the same engine methods as the inspector, so both show one state.
  import { DIAGRAM_TYPES, ROUTES, SHAPE_KINDS, type Engine, type EngineState, type ToolName } from "../engine";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import { KEYS } from "./keys";
  import RecognitionSwitch from "./RecognitionSwitch.svelte";
  import StyleControls from "./StyleControls.svelte";
  import { toolStyle } from "./styleChoice";
  import { rowOf } from "./toolRow";
  import { tooltip } from "./tooltip";

  let {
    engine,
    state,
    types,
    ontype,
    recognizing,
    onrecognize,
  }: {
    engine: Engine;
    state: EngineState;
    /** Whether the row of diagram types is open, in place of the tool's row. */
    types: boolean;
    /** Adds a diagram that starts with `source`. */
    ontype: (source: string) => void;
    recognizing: boolean;
    onrecognize: () => void;
  } = $props();

  let row = $derived(rowOf(state.tool));
  const names = { pen: "Pen choices", shape: "Shapes", connector: "Connector choices" } as const;
  const connectorKinds: { tool: ToolName & ("line" | "arrow"); name: string }[] = [
    { tool: "line", name: "Line" },
    { tool: "arrow", name: "Arrow" },
  ];
  const routeIcon = (route: string) => `route${route[0].toUpperCase()}${route.slice(1)}` as IconName;

  // Keeps the focus where it is, so a click on the row does not end the text being written.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

{#if types}
  <div class="row ui-panel" role="toolbar" aria-label="Diagram types">
    {#each DIAGRAM_TYPES as t (t.name)}
      <button type="button" class="ui-text-btn" onmousedown={keepFocus} onclick={() => ontype(t.source)}>{t.name}</button>
    {/each}
  </div>
{:else if row}
  <div class="row ui-panel" role="toolbar" aria-label={names[row]}>
    {#if row === "shape"}
      {#each SHAPE_KINDS as k (k.kind)}
        <button type="button" class="choice" use:tooltip={{ label: k.name, key: k.kind === "ellipse" ? KEYS.ellipse : undefined }} aria-label={k.name} aria-pressed={state.shapeKind === k.kind} onmousedown={keepFocus} onclick={() => engine.setShapeKind(k.kind)}>
          <Icon name={k.kind} size={18} />
        </button>
      {/each}
    {:else if row === "connector"}
      {#each connectorKinds as c (c.tool)}
        <button type="button" class="choice" use:tooltip={{ label: c.name, key: KEYS[c.tool] }} aria-label={c.name} aria-pressed={state.connectorKind === c.tool} onmousedown={keepFocus} onclick={() => engine.setTool(c.tool)}>
          <Icon name={c.tool} size={18} />
        </button>
      {/each}
      <span class="divider"></span>
      {#each ROUTES as r (r.value)}
        <button type="button" class="choice" use:tooltip={{ label: r.name }} aria-label={r.name} aria-pressed={state.connector.route === r.value} onmousedown={keepFocus} onclick={() => engine.setConnector({ route: r.value })}>
          <Icon name={routeIcon(r.value)} size={18} />
        </button>
      {/each}
    {:else}
      <StyleControls choice={toolStyle(state)} layout="bar" oncolor={(c) => engine.setColor(c)} onwidth={(w) => engine.setWidth(w)} onpreview={(w) => engine.previewWidth(w)} />
      <span class="divider"></span>
      <RecognitionSwitch {recognizing} {onrecognize} />
    {/if}
  </div>
{/if}

<style>
  /* Centred below the toolbar, which is 10px from the top and 40px high. */
  .row {
    position: absolute;
    top: 54px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    width: max-content;
    max-width: calc(100% - 24px);
    gap: 1px;
    padding: 4px;
  }

  .choice {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text);
    cursor: pointer;
  }

  .choice:hover {
    background: var(--ui-hover);
  }

  .choice[aria-pressed="true"] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  .divider {
    width: 1px;
    height: 18px;
    margin: 0 3px;
    background: var(--ui-line);
  }
</style>
