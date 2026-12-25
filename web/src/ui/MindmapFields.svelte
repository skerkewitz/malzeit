<script lang="ts">
  // A mind map's colours in the inspector (inspector spec, "Mind map colours in the inspector"):
  // what they tell apart, and the colour of each level or main branch. They are written into the
  // settings of the diagram's own source. Inspector.svelte loads this file, and Mermaid's parser
  // with it, only for a mind map.
  import { onDestroy } from "svelte";
  import { canSetColors, mindmapPalette, ownColors, setPaletteColor, shownColors, type Engine, type Look, type MindmapColors } from "../engine";
  import { mindmapNodes } from "../engine/mindmap";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import ColorPopup from "./ColorPopup.svelte";
  import { DiagramEdit } from "./diagramEdit";
  import InspectorRow from "./InspectorRow.svelte";
  import { hexOf, resetColors, switchColors } from "./mindmapColors";
  import { lineColors } from "./styleLists";

  let {
    engine,
    diagram,
    open,
    onopen,
    onsay,
  }: {
    engine: Engine;
    diagram: { id: string; source: string; look: Look };
    /** The row of the inspector whose popup is open, and what opens or closes one. */
    open: string | null;
    onopen: (row: string | null) => void;
    onsay: (message: string) => void;
  } = $props();

  const CHOICES: Choice<MindmapColors>[] = [
    { value: "none", name: "Off", detail: "Grey, like the other diagrams" },
    { value: "depth", name: "By depth", detail: "One colour for each level" },
    { value: "branch", name: "By branch", detail: "One colour for each main branch and all below it" },
  ];

  const source = $derived(diagram.source);
  const colors = $derived(shownColors(source, diagram.look));
  /** Off is grey, which only Plain draws: the other looks have the colours of the main branches instead. */
  const choices = $derived(diagram.look === "plain" ? CHOICES : CHOICES.slice(1));
  const changeable = $derived(canSetColors(source));
  const palette = $derived(mindmapPalette(source, hexOf, diagram.look));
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
    picking ??= new DiagramEdit(engine, diagram.id, onsay);
    picking.show((now) => setPaletteColor(now, slot, color));
  }

  function picked(): void {
    void picking?.end();
    picking = null;
  }

  function takeBack(): void {
    picking?.takeBack();
    picked();
  }

  function change(how: (source: string) => string): void {
    picked();
    const edit = new DiagramEdit(engine, diagram.id, onsay);
    edit.show(how);
    void edit.end();
  }

  onDestroy(picked);
</script>

<div class="switch">
  <ChoiceRow label="Mind map colours" items={choices} selected={colors} onpick={(value) => change((now) => switchColors(diagram.id, now, value))} disabled={!changeable} takesFocus>
    {#snippet children(c)}{c.name}{/snippet}
  </ChoiceRow>
</div>
{#if !changeable}
  <p class="ui-hint">This source writes its settings in braces. Change the colours in the source.</p>
{:else if colors !== "none"}
  <div class="colors">
    {#each names as name, i (i)}
      {#snippet level()}
        <span class="ui-color" style:background={palette[i]}></span>
        <span class="name">{name}</span>
        <code>{palette[i]}</code>
      {/snippet}
      <InspectorRow row={{ name: `Colour of ${name}`, value: palette[i] }} wide={level} open={open === `mindmap-${i}`} onopen={(on) => onopen(on ? `mindmap-${i}` : null)}>
        <ColorPopup label="Colour" items={lineColors()} value={palette[i]} opacity={false} onpick={(color) => { pick(i, color); picked(); }} onpreview={(color) => (color === null ? takeBack() : pick(i, color))} />
      </InspectorRow>
    {/each}
  </div>
{/if}
{#if changeable && changed}
  <Button class="ui-button" tip={{ label: "Reset colours", detail: "Takes your own colours out of the source" }} text="Reset colours" onclick={() => change((now) => resetColors(diagram.id, now))} takesFocus />
{/if}

<style>
  .switch :global(button) {
    color: var(--ui-text);
    font: inherit;
    white-space: nowrap;
  }

  .switch :global(button:disabled) {
    color: var(--ui-text-3);
    cursor: default;
  }

  .colors {
    /* A long name is cut off and never makes the panel wider. */
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    margin: 0 -12px;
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
</style>
