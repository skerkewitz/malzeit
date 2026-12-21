<script lang="ts" module>
  import type { IconName } from "./icons";

  export interface Choice {
    value: string;
    name: string;
    icon?: IconName;
    /** A colour shown as a swatch; "none" for a crossed-out one. */
    swatch?: string;
    /** A key shown at the end of the line. */
    key?: string;
  }
</script>

<script lang="ts">
  // A button that opens a small menu of choices below or above it, such as the shapes on the tool bar's
  // shape button and the kind and fill in the quick bar. Picking one closes the menu; so do
  // Escape, wherever the focus is, and a press outside it. The focus stays where it was, so a
  // text being written does not end.
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { tooltip, type Tip } from "./tooltip";

  let {
    label,
    tip,
    items,
    selected,
    onpick,
    trigger,
    triggerClass = "",
    above = false,
    open = $bindable(false),
  }: {
    label: string;
    /** What the button chooses, with the current choice. */
    tip: Tip;
    items: readonly Choice[];
    selected: string | null;
    onpick: (value: string) => void;
    trigger: Snippet;
    triggerClass?: string;
    /** Opens above the button, for one at the bottom of the page. */
    above?: boolean;
    open?: boolean;
  } = $props();

  let root: HTMLElement | undefined = $state();

  function pick(value: string): void {
    open = false;
    onpick(value);
  }

  function onWindowDown(e: PointerEvent): void {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  function onWindowKey(e: KeyboardEvent): void {
    if (!open || e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    open = false;
  }

  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<svelte:window onpointerdowncapture={onWindowDown} onkeydowncapture={onWindowKey} />

<span class="choice" bind:this={root}>
  <button
    type="button"
    class={triggerClass}
    use:tooltip={tip}
    aria-label={label}
    aria-haspopup="menu"
    aria-expanded={open}
    onmousedown={keepFocus}
    onclick={() => (open = !open)}
  >
    {@render trigger()}
  </button>
  {#if open}
    <div class="menu ui-panel" class:above role="menu" aria-label={label}>
      {#each items as item (item.value)}
        <button type="button" role="menuitemradio" aria-checked={selected === item.value} aria-label={item.name} onmousedown={keepFocus} onclick={() => pick(item.value)}>
          {#if item.icon}<Icon name={item.icon} size={18} />{/if}
          {#if item.swatch !== undefined}
            <span class="swatch" class:none={item.swatch === "none"} style:background={item.swatch === "none" ? undefined : item.swatch}></span>
          {/if}
          <span class="name">{item.name}</span>
          {#if item.key}<span class="key">{item.key}</span>{/if}
        </button>
      {/each}
    </div>
  {/if}
</span>

<style>
  .choice {
    position: relative;
    display: inline-flex;
  }

  .menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 5;
    min-width: 160px;
    padding: 4px;
  }

  .menu.above {
    top: auto;
    bottom: calc(100% + 6px);
  }

  [role="menuitemradio"] {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 30px;
    padding: 0 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }

  [role="menuitemradio"]:hover {
    background: var(--ui-hover);
  }

  [role="menuitemradio"][aria-checked="true"] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  .name {
    flex: 1;
  }

  .key {
    color: var(--ui-text-3);
    font: var(--ui-key-font);
  }

  .swatch {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    box-shadow: var(--ui-edge);
  }

  /* No fill: a white swatch crossed out. */
  .swatch.none {
    background: linear-gradient(to top right, transparent calc(50% - 1px), var(--ui-error) calc(50% - 1px), var(--ui-error) calc(50% + 1px), transparent calc(50% + 1px)), #fff;
  }
</style>
