<script lang="ts" generics="T extends string | number">
  // A choice of one value out of a few behind a button that shows the chosen one, such as the
  // kind, fill and line colour in the quick bar. Picking one closes the menu.
  // ChoiceRow.svelte is the same choice with all values in sight.
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";
  import type { Choice, ChoiceGroup } from "./choice";
  import Popup from "./Popup.svelte";
  import { swatchOf } from "./styleLists";
  import type { Tip } from "./tooltip.svelte";

  let {
    label,
    tip,
    items = [],
    groups,
    selected,
    onpick,
    trigger,
    triggerClass = "",
    above = false,
  }: {
    label: string;
    /** What the button chooses, with the current choice. */
    tip: Tip;
    items?: readonly Choice<T>[];
    /** The choices under headings, in place of `items`: the first two side by side, the others below. */
    groups?: readonly ChoiceGroup<T>[];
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

<Popup {label} {above} bind:open panelClass="ui-panel choices {groups ? 'grouped' : ''}">
  {#snippet button(opener)}
    <Button {...opener} class={triggerClass} {tip} name={label}>{@render trigger()}</Button>
  {/snippet}
  {#if groups}
    {#each groups as group (group.name)}
      <div class="group" role="group" aria-label={group.name}>
        <span class="ui-group-title heading" aria-hidden="true">{group.name}</span>
        {#each group.items as item (item.value)}{@render choice(item)}{/each}
      </div>
    {/each}
  {:else}
    {#each items as item (item.value)}{@render choice(item)}{/each}
  {/if}
</Popup>

{#snippet choice(item: Choice<T>)}
  <Button role="menuitemradio" aria-checked={selected === item.value} name={item.name} icon={item.icon} iconSize={18} onclick={() => pick(item.value)}>
    {#if item.swatch !== undefined}
      <span class={["ui-color", { "ui-none": item.swatch === "none" }]} style:background={item.swatch === "none" ? undefined : swatchOf(item.swatch)}></span>
    {/if}
    <span class="name">{item.name}</span>
    {#if item.key}<span class="key">{item.key}</span>{/if}
  </Button>
{/snippet}

<style>
  :global(.choices) {
    min-width: 160px;
  }

  :global(.choices [aria-checked="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  :global(.choices.grouped) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 4px;
  }

  .group:nth-child(n + 3) {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px solid var(--ui-line);
  }

  .heading {
    grid-column: 1 / -1;
    padding: 4px 8px;
  }

  .name {
    flex: 1;
  }

  .key {
    color: var(--ui-text-3);
    font: var(--ui-key-font);
  }
</style>
