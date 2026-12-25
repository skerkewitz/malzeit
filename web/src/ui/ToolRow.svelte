<script lang="ts">
  // The row of choices hanging below the toolbar while the pen, the highlighter, the shape tool or the connector
  // tool is active (tool-selection spec, "The tool option bar"): the shapes,
  // with a meaning, plain, and the further ones of a flowchart;
  // Line, Arrow, the routes of new connectors and the words for the arrow drawn last; the pen's colours, widths (as in the quick bar) and
  // the recognition switch; the highlighter's colours and widths. The Mermaid button opens the diagram types in its place. Its buttons call the same engine methods as the inspector, so both show one state.
  import { ARROW_RULE, ARROW_WORDS, DIAGRAM_TYPES, type Engine, type EngineState, type ShapeEntry } from "../engine";
  import Button from "./Button.svelte";
  import type { Choice, ChoiceGroup } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { KEYS } from "./keys";
  import { ROW_TOP, SECOND_LINE, TOP_EDGE } from "./placement";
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
    middle,
    board,
    second,
    width = $bindable(0),
    height = $bindable(0),
  }: {
    engine: Engine;
    state: EngineState;
    /** Whether the diagram types are open, in place of the options of the tool. */
    types: boolean;
    /** Adds a diagram that starts with `source`. */
    ontype: (source: string) => void;
    recognizing: boolean;
    onrecognize: () => void;
    /** The toolbar's middle and the board's width, and whether the toolbar is on the second line. */
    middle: number;
    board: number;
    second: boolean;
    /** Its width, and its height, 0 while there is no row, for what goes below it. */
    width?: number;
    height?: number;
  } = $props();

  let row = $derived(rowOf(state.tool));
  const names = { pen: "Pen choices", highlighter: "Highlighter choices", shape: "Shapes", connector: "Connector choices" } as const;
  const CONNECTORS: Choice<"line" | "arrow">[] = [
    { value: "line", name: "Line", icon: "line", key: KEYS.line },
    { value: "arrow", name: "Arrow", icon: "arrow", key: KEYS.arrow },
  ];

  /** The arrow drawn last while it can take a word. Without one the words are grey, but keep their
   * place and their tooltips. */
  let offered = $derived(state.offeredArrow);
  let wordDetail = $derived(offered ? ARROW_RULE : "First draw an arrow from one object to another");

  let top = $derived(ROW_TOP + (second ? SECOND_LINE : 0));
  $effect(() => {
    if (!types && !row) height = 0;
  });
  /** Centred below the toolbar, but inside the board; the percentages are of the row's own width. */
  let shift = $derived(`translateX(clamp(${TOP_EDGE - middle}px, -50%, calc(${board - TOP_EDGE - middle}px - 100%)))`);

  function pickWord(word: string): void {
    if (offered) engine.labelConnectors([offered], word);
  }
</script>

{#snippet shapes(group: ChoiceGroup<ShapeEntry>, named: boolean)}
  <span class="ui-group-title heading" aria-hidden="true">{group.name}</span>
  <div class="items">
    <ChoiceRow label={group.name} look="loose" buttonClass={named ? "tool-choice named" : "tool-choice"} iconSize={18} items={group.items} selected={state.shapeKind} onpick={(shapeKind) => engine.applyStyle({ shapeKind })}>
      {#snippet children(item)}{#if named}<span>{item.name}</span>{/if}{/snippet}
    </ChoiceRow>
  </div>
{/snippet}

{#if types}
  <div class="row ui-panel" role="toolbar" aria-label="Diagram types" style:left="{middle}px" style:top="{top}px" style:transform={shift} bind:offsetWidth={width} bind:offsetHeight={height}>
    {#each DIAGRAM_TYPES as t (t.name)}
      <Button class="ui-text-btn" text={t.name} onclick={() => ontype(t.source)} />
    {/each}
  </div>
{:else if row}
  <div class={["row ui-panel", { shapes: row === "shape" }]} role="toolbar" aria-label={names[row]} style:left="{middle}px" style:top="{top}px" style:transform={shift} bind:offsetWidth={width} bind:offsetHeight={height}>
    {#if row === "shape"}
      {#each KIND_GROUPS.slice(0, 2) as group, i (group.name)}
        {#if i > 0}<span class="divider tall"></span>{/if}
        <div>{@render shapes(group, true)}</div>
      {/each}
      <div class="forms">
        {#each KIND_GROUPS.slice(2) as group (group.name)}
          <div class="plain">{@render shapes(group, false)}</div>
        {/each}
      </div>
    {:else if row === "connector"}
      <ChoiceRow look="loose" buttonClass="tool-choice" iconSize={18} items={CONNECTORS} selected={state.connectorKind} onpick={(kind) => engine.setTool(kind)} />
      <span class="divider"></span>
      <ChoiceRow look="loose" buttonClass="tool-choice" iconSize={18} items={ROUTE_CHOICES} selected={state.connector.route} onpick={(route) => engine.applyStyle({ connector: { route } })} />
      <!-- Without it Select is active once the arrow is drawn, and its quick bar has the words. -->
      {#if state.keepTool}
        <span class="divider"></span>
        <span class="words" role="group" aria-label="Words for the new arrow">
          {#each ARROW_WORDS as { word, says } (word)}
            <Button class="ui-text-btn" tip={{ label: `Write "${word}" on the arrow`, detail: offered ? `${says}. ${ARROW_RULE}` : wordDetail }} text={word} aria-disabled={!offered} onclick={() => pickWord(word)} />
          {/each}
          <Button class="ui-text-btn" tip={{ label: "Write your own word", key: KEYS.edit, detail: wordDetail }} text="Own…" aria-disabled={!offered} onclick={() => engine.writeOffered()} />
        </span>
      {/if}
    {:else}
      <StyleControls choice={toolStyle(state)} layout="bar" onchange={(changes) => engine.applyStyle(changes)} onpreview={(changes) => engine.previewStyle(changes)} />
      {#if row === "pen"}
        <span class="divider"></span>
        <RecognitionSwitch {recognizing} {onrecognize} />
      {/if}
    {/if}
  </div>
{/if}

<style>
  .row {
    position: absolute;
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

  /* The two groups with a meaning side by side, the plain and the further shapes below them. As wide as the names are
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

  .forms {
    display: flex;
    flex-wrap: wrap;
    grid-column: 1 / -1;
    justify-content: space-between;
    column-gap: 10px;
    margin-top: 5px;
    padding-top: 5px;
    border-top: 1px solid var(--ui-line);
  }

  .plain {
    display: flex;
    align-items: center;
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
