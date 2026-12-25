<script lang="ts">
  // The list of what pasting the copied style would change on the objects `ids`, each part with its
  // old and its new value and a tick to leave it out (copy-style spec, "Choose what to paste"). Enter
  // pastes what is ticked; Escape, a press elsewhere and another selection close it.
  import { untrack } from "svelte";
  import type { Area, Engine, EngineState, StyleAttribute } from "../engine";
  import Button from "./Button.svelte";
  import { describeDifference, type ShownValue } from "./copiedStyle";
  import { swatchLook, swatchOf } from "./styleLists";
  import { bands, hierarchyPanel, overviewMap, searchPanel } from "./overBoard.svelte";
  import { coversPage } from "./Popup.svelte";
  import { followDrawn, popoverPlace, sameRect, type Size } from "./placement";

  let { engine, state: es, ids, area, onclose }: { engine: Engine; state: EngineState; ids: string[]; area: Size; onclose: () => void } = $props();

  const WIDTH = 330;

  let root: HTMLElement | undefined = $state();
  let height = $state(0);
  let box = $state.raw<Area | null>(null);
  /** The attributes the user unticked. */
  let left: StyleAttribute[] = $state([]);

  let rows = $derived.by(() => {
    void es;
    return (engine.styleChanges(ids)?.changes ?? []).map(describeDifference);
  });
  let ticked = $derived(rows.map((r) => r.name).filter((name) => !left.includes(name)));
  let at = $derived(box && popoverPlace(box, { w: WIDTH, h: height }, area, bands, box.y + box.h, overviewMap.at, searchPanel.at, hierarchyPanel.at));

  $effect(() =>
    followDrawn(engine, () => {
      const next = engine.boxOf(ids);
      if (!sameRect(next, box)) box = next;
    }),
  );

  // Nothing left to change, as when someone else in the room made it so, or something else to do.
  const selected = untrack(() => engine.getSelection().join());
  $effect(() => {
    void es;
    if (!rows.length || (es.tool !== "select" && es.tool !== "lasso") || engine.getSelection().join() !== selected) onclose();
  });

  // The first tick has the focus, so that Space and Tab work through the list.
  $effect(() => root?.querySelector("input")?.focus());

  function paste(): void {
    // Before it closes, which takes the objects away.
    if (ticked.length) engine.pasteStyle(ids, ticked);
    onclose();
  }

  function onKey(e: KeyboardEvent): void {
    const here = root?.contains(e.target as Node);
    // Space ticks here and does not take the hand to pan the board.
    if (e.key === " " && here) e.stopPropagation();
    if ((e.key !== "Enter" && e.key !== "Escape") || e.defaultPrevented || coversPage()) return;
    if (e.key === "Enter" && here && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Enter") paste();
    else onclose();
  }

  function onPress(e: PointerEvent): void {
    if (!root?.contains(e.target as Node)) onclose();
  }
</script>

<svelte:window onkeydowncapture={onKey} onpointerdowncapture={onPress} />

{#snippet value(v: ShownValue)}
  <span class="value">{#if v.swatch}<span class={["ui-color", swatchLook(v.swatch)]} style:background={swatchOf(v.swatch)}></span>{/if}{v.text}</span>
{/snippet}

<div class="parts ui-panel" role="dialog" aria-label="Paste parts of style" bind:this={root} bind:offsetHeight={height} style:width="{WIDTH}px" style:left="{at?.x ?? 0}px" style:top="{at?.y ?? 0}px" style:visibility={at ? undefined : "hidden"}>
  <h3 class="ui-title">Paste style</h3>
  <div class="rows">
    {#each rows as row (row.name)}
      <label>
        <input type="checkbox" checked={!left.includes(row.name)} onchange={(e) => (left = e.currentTarget.checked ? left.filter((n) => n !== row.name) : [...left, row.name])} />
        <span class="name">{row.label}</span>
        {@render value(row.from)}
        <span class="arrow" role="img" aria-label="becomes">→</span>
        {@render value(row.to)}
      </label>
    {/each}
  </div>
  <div class="foot">
    <Button class="ui-text-btn" text="Cancel" onclick={onclose} />
    <Button class="ui-text-btn" text="Paste" disabled={!ticked.length} onclick={paste} />
  </div>
</div>

<style>
  .parts {
    position: absolute;
    z-index: 6;
    box-sizing: border-box;
    padding: 10px 12px 8px;
  }

  .rows {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    margin-top: 6px;
  }

  label {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: center;
    column-gap: 8px;
    min-height: 28px;
    cursor: pointer;
  }

  input {
    margin: 0;
    accent-color: var(--ui-accent);
  }

  .value {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--ui-text-2);
  }

  .arrow {
    color: var(--ui-text-3);
  }

  .foot {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    margin-top: 6px;
  }
</style>
