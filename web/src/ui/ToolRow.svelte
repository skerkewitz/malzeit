<script lang="ts">
  // The row of choices hanging below the toolbar while the pen, the shape tool or the connector
  // tool is active (tool-selection spec, "A row of choices for the active tool"): the shapes,
  // with a meaning and plain;
  // Line, Arrow, the routes of new connectors and the words for the arrow drawn last; the pen's colours, widths (as in the quick bar) and
  // the recognition switch. The Mermaid button opens a row of diagram types in its place. Its buttons call the same engine methods as the inspector, so both show one state.
  import { ARROW_RULE, ARROW_WORDS, DIAGRAM_TYPES, type Engine, type EngineState } from "../engine";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { KEYS } from "./keys";
  import RecognitionSwitch from "./RecognitionSwitch.svelte";
  import StyleControls from "./StyleControls.svelte";
  import { toolStyle } from "./styleChoice";
  import { KIND_GROUPS, ROUTE_CHOICES } from "./styleLists";
  import { rowOf } from "./toolRow";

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
  const CONNECTORS: Choice<"line" | "arrow">[] = [
    { value: "line", name: "Line", icon: "line", key: KEYS.line },
    { value: "arrow", name: "Arrow", icon: "arrow", key: KEYS.arrow },
  ];

  /** The arrow drawn last while it can take a word. Without one the words are grey, but keep their
   * place and their tooltips. */
  let offered = $derived(state.offeredArrow);
  let wordDetail = $derived(offered ? ARROW_RULE : "First draw an arrow from one object to another");

  function pickWord(word: string): void {
    if (offered) engine.labelConnectors([offered], word);
  }
</script>

{#if types}
  <div class="row ui-panel" role="toolbar" aria-label="Diagram types">
    {#each DIAGRAM_TYPES as t (t.name)}
      <Button class="ui-text-btn" text={t.name} onclick={() => ontype(t.source)} />
    {/each}
  </div>
{:else if row}
  <div class={["row ui-panel", { shapes: row === "shape" }]} role="toolbar" aria-label={names[row]}>
    {#if row === "shape"}
      {#each KIND_GROUPS as group, i (group.name)}
        {const plain = $derived(i === KIND_GROUPS.length - 1)}
        {#if i > 0 && !plain}<span class="divider tall"></span>{/if}
        <div class={{ plain }}>
          <span class="ui-group-title heading" aria-hidden="true">{group.name}</span>
          <div class="items">
            <ChoiceRow label={group.name} look="loose" buttonClass={plain ? "tool-choice" : "tool-choice named"} iconSize={18} items={group.items} selected={state.shapeKind} onpick={(shapeKind) => engine.applyStyle({ shapeKind })}>
              {#snippet children(item)}{#if !plain}<span>{item.name}</span>{/if}{/snippet}
            </ChoiceRow>
          </div>
        </div>
      {/each}
    {:else if row === "connector"}
      <ChoiceRow look="loose" buttonClass="tool-choice" iconSize={18} items={CONNECTORS} selected={state.connectorKind} onpick={(kind) => engine.setTool(kind)} />
      <span class="divider"></span>
      <ChoiceRow look="loose" buttonClass="tool-choice" iconSize={18} items={ROUTE_CHOICES} selected={state.connector.route} onpick={(route) => engine.applyStyle({ connector: { route } })} />
      <span class="divider"></span>
      <span class="words" role="group" aria-label="Words for the new arrow">
        {#each ARROW_WORDS as { word, says } (word)}
          <Button class="ui-text-btn" tip={{ label: `Write "${word}" on the arrow`, detail: offered ? `${says}. ${ARROW_RULE}` : wordDetail }} text={word} aria-disabled={!offered} onclick={() => pickWord(word)} />
        {/each}
        <Button class="ui-text-btn" tip={{ label: "Write your own word", key: "Enter", detail: wordDetail }} text="Own…" aria-disabled={!offered} onclick={() => engine.writeOffered()} />
      </span>
    {:else}
      <StyleControls choice={toolStyle(state)} layout="bar" onchange={(changes) => engine.applyStyle(changes)} onpreview={(changes) => engine.previewStyle(changes)} />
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
    flex-wrap: wrap;
    align-items: center;
    width: max-content;
    max-width: calc(100% - 24px);
    gap: 1px;
    padding: 4px;
  }

  .row :global(.tool-choice) {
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

  .row :global(.tool-choice:hover) {
    background: var(--ui-hover);
  }

  .row :global(.tool-choice[aria-pressed="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  /* The two groups with a meaning side by side, the plain shapes below them. As wide as the names are
     in the system's font: on more lines the row would cover more of the board. */
  .shapes {
    display: grid;
    grid-template-columns: auto auto auto;
    align-items: start;
    padding: 6px;
  }

  .heading {
    padding: 0 6px 2px;
  }

  .items {
    display: flex;
    flex-wrap: wrap;
    gap: 1px;
  }

  .plain {
    display: flex;
    grid-column: 1 / -1;
    align-items: center;
    margin-top: 5px;
    padding-top: 5px;
    border-top: 1px solid var(--ui-line);
  }

  .plain .heading {
    padding-bottom: 0;
  }

  .row :global(.tool-choice.named) {
    grid-auto-flow: column;
    gap: 5px;
    width: auto;
    padding: 0 7px;
    font: inherit;
    white-space: nowrap;
  }

  .divider.tall {
    height: 44px;
  }

  .words {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  .words :global([aria-disabled="true"]) {
    background: transparent;
    color: var(--ui-text-3);
    cursor: default;
  }

  .divider {
    width: 1px;
    height: 18px;
    margin: 0 3px;
    background: var(--ui-line);
  }
</style>
