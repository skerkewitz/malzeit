<script lang="ts" module>
  import type { IconName } from "./icons";

  export interface MoreItem {
    label: string;
    icon: IconName;
    /** The key shown at the end of the line, as the main menu writes it. */
    keys: string;
    /** Items of one group stand together; a line separates the groups. */
    group: number;
    run: () => void;
  }

  /** A switch at the end of the menu, about what its items do; the menu stays open. */
  export interface MoreOption {
    label: string;
    on: boolean;
    set: (on: boolean) => void;
  }
</script>

<script lang="ts">
  // A button of a quick bar and its menu of actions on the bar's objects, each with its key: More
  // (⋮) at the end, or Align (quick-bar spec, "The More menu" and "Align in the quick bar"). A
  // pick runs the item and closes the menu.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import Popup from "./Popup.svelte";
  import type { Tip } from "./tooltip.svelte";

  let {
    items,
    option,
    label = "More",
    icon = "more",
    tip = { label: "More actions" },
  }: { items: readonly MoreItem[]; option?: MoreOption; label?: string; icon?: IconName; tip?: Tip } = $props();

  let open = $state(false);

  function choose(item: MoreItem): void {
    open = false;
    item.run();
  }
</script>

<Popup {label} align="right" bind:open panelClass="ui-panel actions">
  {#snippet button(opener)}
    <Button {...opener} class="ui-icon-btn ui-small actions-btn" {tip} name={label} {icon} iconSize={15} />
  {/snippet}
  {#each items as item, i (item.label)}
    {#if i > 0 && item.group !== items[i - 1].group}<span role="separator"></span>{/if}
    <Button role="menuitem" name={item.label} icon={item.icon} onclick={() => choose(item)}>
      <span class="label">{item.label}</span>
      <span class="keys">{item.keys}</span>
    </Button>
  {/each}
  {#if option}
    <span role="separator"></span>
    <Button role="menuitemcheckbox" aria-checked={option.on} name={option.label} onclick={() => option.set(!option.on)}>
      <span class={["box", { on: option.on }]}>{#if option.on}<Icon name="check" size={12} />{/if}</span>
      <span class="label">{option.label}</span>
    </Button>
  {/if}
</Popup>

<style>
  :global(.actions-btn[aria-expanded="true"]) {
    background: var(--ui-hover);
  }

  :global(.actions) {
    min-width: 220px;
  }

  .box {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    border: 1px solid var(--ui-text-3);
    border-radius: 4px;
  }

  .box.on {
    border-color: var(--ui-accent);
    background: var(--ui-accent);
    color: #fff;
  }

  .label {
    flex: 1;
  }

  .keys {
    margin-left: 16px;
    color: var(--ui-text-3);
    font: var(--ui-key-font);
  }
</style>
