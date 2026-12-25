<script lang="ts">
  // What to add at the end of an arrow drawn from a dot to the empty board (connect-from-dots spec).
  // Enter adds the same again; Escape, and a press on the board, leave the arrow's end loose.
  import type { ConnectChoice, Engine } from "../engine";
  import Button from "./Button.svelte";
  import type { ChoiceGroup } from "./choice";
  import { coversPage } from "./Popup.svelte";
  import { followDrawn, keepInside, MARGIN, type Point, type Size } from "./placement";
  import { KIND_GROUPS } from "./styleLists";

  let { engine, end, area }: { engine: Engine; end: Point; area: Size } = $props();

  const GROUPS: readonly ChoiceGroup<ConnectChoice>[] = [
    { name: "Writing", items: [{ value: "text", name: "Text", icon: "text" }, { value: "note", name: "Note", icon: "note" }] },
    ...KIND_GROUPS,
  ];

  let w = $state(0);
  let h = $state(0);
  let view = $state.raw({ x: 0, y: 0, zoom: 1 });
  $effect(() => followDrawn(engine, () => (view = engine.getView())));
  let at = $derived(keepInside({ x: (end.x - view.x) * view.zoom + 6, y: (end.y - view.y) * view.zoom - 20 }, { w, h }, area, MARGIN));

  function onKey(e: KeyboardEvent): void {
    // The object the arrow came from is still selected, and is not what Delete is meant for here.
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if ((e.key !== "Enter" && e.key !== "Escape") || e.defaultPrevented || coversPage()) return;
    if (e.key === "Enter" && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    e.stopPropagation();
    engine.connectWith(e.key === "Enter" ? "same" : null);
  }
</script>

<svelte:window onkeydowncapture={onKey} />

<div class="ui-panel menu" role="menu" aria-label="Add at the end" bind:clientWidth={w} bind:clientHeight={h} style:left="{at.x}px" style:top="{at.y}px">
  <Button class="ui-text-btn" role="menuitem" text="Same again" onclick={() => engine.connectWith("same")}><kbd>Enter</kbd></Button>
  {#each GROUPS as group (group.name)}
    <div role="group" aria-label={group.name}>
      <span class="ui-group-title" aria-hidden="true">{group.name}</span>
      <div class="grid">
        {#each group.items as c (c.value)}
          <Button class="ui-icon-btn" role="menuitem" tip={{ label: c.name, detail: c.detail }} icon={c.icon} iconSize={20} onclick={() => engine.connectWith(c.value)} />
        {/each}
      </div>
    </div>
  {/each}
</div>

<style>
  .menu {
    position: absolute;
    z-index: 6;
    display: grid;
    gap: 6px;
    padding: 8px;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(5, max-content);
    gap: 4px;
  }

  kbd {
    margin-left: 8px;
    font: inherit;
    opacity: 0.55;
  }
</style>
