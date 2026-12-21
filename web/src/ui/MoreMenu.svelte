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
  // (⋮) at the end, or Align (quick-bar spec, "The More menu" and "Align in the quick bar"). A pick runs the item and closes the
  // menu; Escape, wherever the focus is, and a press outside close it and do nothing else. The
  // menu opens below the button, or above it when there is no room below and more above. The focus stays where
  // it was, so a text being written does not end.
  import Icon from "./Icon.svelte";
  import { tooltip, type Tip } from "./tooltip";

  let {
    items,
    option,
    label = "More",
    icon = "more",
    tip = { label: "More actions" },
  }: { items: readonly MoreItem[]; option?: MoreOption; label?: string; icon?: IconName; tip?: Tip } = $props();

  let open = $state(false);
  let up = $state(false);
  /** Whether the menu runs to the right of the button, as it has no room to the left. */
  let rightwards = $state(false);
  /** The most height the menu may take on the side it opens to; it scrolls beyond. */
  let room = $state(0);
  let root: HTMLElement | undefined = $state();

  /** The height of one item and of the menu's padding and lines, to know whether it fits below. */
  const ITEM_HEIGHT = 30;
  const PADDING = 48;
  /** More than the widest menu takes. */
  const MENU_WIDTH = 270;
  /** The space between the button and the menu, and between the menu and the window's edge. */
  const GAP = 14;

  function toggle(e: MouseEvent): void {
    if (!open) {
      const button = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const below = window.innerHeight - button.bottom - GAP;
      const above = button.top - GAP;
      up = below < (items.length + (option ? 1 : 0)) * ITEM_HEIGHT + PADDING && above > below;
      room = up ? above : below;
      rightwards = button.right < MENU_WIDTH;
    }
    open = !open;
  }

  function choose(item: MoreItem): void {
    open = false;
    item.run();
  }

  function closeOutside(e: PointerEvent): void {
    if (!open || !root || root.contains(e.target as Node)) return;
    open = false;
  }

  /** Escape is caught before the board sees it, so the selection stays. */
  function escape(e: KeyboardEvent): void {
    if (open && e.key === "Escape") {
      e.stopPropagation();
      e.preventDefault();
      open = false;
    }
  }

  function arrows(e: KeyboardEvent): void {
    if (!open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const list = [...(root?.querySelectorAll<HTMLButtonElement>("[role^=menuitem]") ?? [])];
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.key === "ArrowDown" ? 1 : list.length - 1;
    list[(at + step) % list.length]?.focus();
  }

  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<svelte:window onpointerdowncapture={closeOutside} onkeydowncapture={escape} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class="more" bind:this={root} onkeydown={arrows}>
  <button
    type="button"
    class="ui-icon-btn ui-small"
    use:tooltip={tip}
    aria-label={label}
    aria-haspopup="menu"
    aria-expanded={open}
    onmousedown={keepFocus}
    onclick={toggle}
  >
    <Icon name={icon} size={15} />
  </button>
  {#if open}
    <div class="menu ui-panel" class:up class:rightwards role="menu" aria-label={label} style:max-height="{room}px">
      {#each items as item, i (item.label)}
        {#if i > 0 && item.group !== items[i - 1].group}<span class="separator" role="separator"></span>{/if}
        <button type="button" role="menuitem" aria-label={item.label} onmousedown={keepFocus} onclick={() => choose(item)}>
          <Icon name={item.icon} size={16} />
          <span class="label">{item.label}</span>
          <span class="keys">{item.keys}</span>
        </button>
      {/each}
      {#if option}
        <span class="separator" role="separator"></span>
        <button type="button" role="menuitemcheckbox" aria-checked={option.on} aria-label={option.label} onmousedown={keepFocus} onclick={() => option.set(!option.on)}>
          <span class="box">{#if option.on}<Icon name="check" size={12} />{/if}</span>
          <span class="label">{option.label}</span>
        </button>
      {/if}
    </div>
  {/if}
</span>

<style>
  .more {
    position: relative;
    display: inline-flex;
  }

  .ui-icon-btn[aria-expanded="true"] {
    background: var(--ui-hover);
  }

  .menu {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 5;
    box-sizing: border-box;
    min-width: 220px;
    overflow-y: auto;
    padding: 4px;
  }

  .menu.rightwards {
    right: auto;
    left: 0;
  }

  .menu.up {
    top: auto;
    bottom: calc(100% + 6px);
  }

  [role^="menuitem"] {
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

  [role^="menuitem"]:hover,
  [role^="menuitem"]:focus-visible {
    outline: none;
    background: var(--ui-hover);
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

  [aria-checked="true"] .box {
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

  .separator {
    display: block;
    height: 1px;
    margin: 4px 0;
    background: var(--ui-line);
  }
</style>
