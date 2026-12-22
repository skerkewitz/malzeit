<script lang="ts">
  // A mind map's colours in the inspector (inspector spec, "Mind map colours in the inspector"):
  // what they tell apart, and the colour of each level or main branch. They are written into the
  // settings of the diagram's own source. Inspector.svelte loads this file, and Mermaid's parser
  // with it, only for a mind map.
  import { onDestroy } from "svelte";
  import { canSetColors, mindmapColors, mindmapPalette, ownColors, setPaletteColor, type Engine, type MindmapColors } from "../engine";
  import { mindmapNodes } from "../engine/mindmap";
  import { DiagramEdit } from "./diagramEdit";
  import { hexOf, resetColors, switchColors } from "./mindmapColors";
  import { tooltip } from "./tooltip";

  let { engine, diagram }: { engine: Engine; diagram: { id: string; source: string } } = $props();

  const CHOICES: { value: MindmapColors; name: string; detail: string }[] = [
    { value: "none", name: "Off", detail: "Grey, like the other diagrams" },
    { value: "depth", name: "By depth", detail: "One colour for each level" },
    { value: "branch", name: "By branch", detail: "One colour for each main branch and all below it" },
  ];

  const source = $derived(diagram.source);
  const colors = $derived(mindmapColors(source));
  const changeable = $derived(canSetColors(source));
  const palette = $derived(mindmapPalette(source, hexOf));
  const changed = $derived(Object.keys(ownColors(source)).length > 0);

  /** The names of the colours in use: the root's, then each level's or each main branch's. */
  const names = $derived.by(() => {
    const nodes = mindmapNodes(source);
    const depths: number[] = [];
    for (const n of nodes) depths.push(n.parent < 0 ? 0 : depths[n.parent] + 1);
    const rest = colors === "depth" ? Array.from({ length: Math.max(0, ...depths) }, (_, i) => `Level ${i + 1}`) : nodes.filter((n) => n.parent === 0).map((n) => n.label);
    return ["Root", ...rest.slice(0, palette.length - 1)];
  });

  /** The edit while a colour is being picked, however often it changes. */
  let picking: DiagramEdit | null = null;

  function pick(slot: number, color: string): void {
    picking ??= new DiagramEdit(engine, diagram.id);
    picking.show((now) => setPaletteColor(now, slot, color));
  }

  function picked(): void {
    void picking?.end();
    picking = null;
  }

  function change(how: (source: string) => string): void {
    picked();
    const edit = new DiagramEdit(engine, diagram.id);
    edit.show(how);
    void edit.end();
  }

  onDestroy(picked);
</script>

<div class="ui-segments" role="group" aria-label="Mind map colours">
  {#each CHOICES as c (c.value)}
    <button type="button" use:tooltip={{ label: c.name, detail: c.detail }} aria-pressed={colors === c.value} disabled={!changeable} onclick={() => change((now) => switchColors(diagram.id, now, c.value))}>{c.name}</button>
  {/each}
</div>
{#if !changeable}
  <p class="ui-hint">This source writes its settings in braces. Change the colours in the source.</p>
{:else if colors !== "none"}
  <div class="colors">
    {#each names as name, i (i)}
      <label>
        <input type="color" aria-label="Colour of {name}" value={palette[i]} oninput={(e) => pick(i, e.currentTarget.value)} onchange={picked} />
        <span class="name">{name}</span>
        <code>{palette[i]}</code>
      </label>
    {/each}
  </div>
{/if}
{#if changeable && changed}
  <button type="button" class="ui-button" use:tooltip={{ label: "Reset colours", detail: "Takes your own colours out of the source" }} onclick={() => change((now) => resetColors(diagram.id, now))}>Reset colours</button>
{/if}

<style>
  .ui-segments button {
    color: var(--ui-text);
    font: inherit;
    white-space: nowrap;
  }

  .ui-segments button:disabled {
    color: var(--ui-text-3);
    cursor: default;
  }

  .colors {
    display: grid;
    margin: 6px 0;
  }

  label {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 26px;
    cursor: pointer;
  }

  .name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  code {
    color: var(--ui-text-2);
    font: var(--ui-small) var(--ui-mono);
  }

  input {
    width: 26px;
    height: 20px;
    padding: 0;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 4px;
    background: none;
    cursor: pointer;
  }

  input::-webkit-color-swatch-wrapper {
    padding: 0;
  }

  input::-webkit-color-swatch {
    border: 0;
    border-radius: 3px;
  }
</style>
