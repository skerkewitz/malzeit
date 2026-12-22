<script lang="ts" generics="T extends string | number">
  // A choice of one value out of a few behind a button that shows the chosen one, such as the
  // kind, fill and line colour in the quick bar. Picking one closes the menu.
  // ChoiceRow.svelte is the same choice with all values in sight.
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import Popup from "./Popup.svelte";
  import type { Tip } from "./tooltip.svelte";

  let {
    label,
    tip,
    items,
    selected,
    onpick,
    trigger,
    triggerClass = "",
    above = false,
  }: {
    label: string;
    /** What the button chooses, with the current choice. */
    tip: Tip;
    items: readonly Choice<T>[];
    selected: T | null;
    onpick: (value: T) => void;
    trigger: Snippet;
    triggerClass?: string;
    /** Opens above the button, for one at the bottom of the page. */
    above?: boolean;
  } = $props();

  let open = $state(false);

  function pick(value: T): void {
    open = false;
    onpick(value);
  }
</script>

<Popup {label} {above} bind:open panelClass="ui-panel choices">
  {#snippet button(opener)}
    <Button {...opener} class={triggerClass} {tip} name={label}>{@render trigger()}</Button>
  {/snippet}
  {#each items as item (item.value)}
    <Button role="menuitemradio" aria-checked={selected === item.value} name={item.name} icon={item.icon} iconSize={18} onclick={() => pick(item.value)}>
      {#if item.swatch !== undefined}
        <span class={["ui-color", { "ui-none": item.swatch === "none" }]} style:background={item.swatch === "none" ? undefined : item.swatch}></span>
      {/if}
      <span class="name">{item.name}</span>
      {#if item.key}<span class="key">{item.key}</span>{/if}
    </Button>
  {/each}
</Popup>

<style>
  :global(.choices) {
    min-width: 160px;
  }

  :global(.choices [aria-checked="true"]) {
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
</style>
