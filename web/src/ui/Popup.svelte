<script lang="ts" module>
  /** Whether something that dropped from a button or a modal dialog is open. Escape ends that before what else is
   * open on the page (giving-up spec, "The order in which things end"). */
  export const coversPage = (): boolean => document.querySelector(".ui-popup-panel, dialog:modal") !== null;
</script>

<script lang="ts">
  // What drops from a button: a menu, or a small panel such as the width's. It opens below, or
  // above when there is no room below and more above, and scrolls when neither side has enough.
  // Escape, wherever the focus is, and a press outside close it and do nothing else. The arrow
  // keys go through a menu's items. The focus stays where it was, so a text being written does
  // not end. The items of a menu look alike here; a menu may set its own look over that.
  import type { Snippet } from "svelte";
  import { dropTyped } from "./typedField";

  /** What the button gets, to spread on it. */
  interface Opener {
    "aria-haspopup": "menu" | "dialog";
    "aria-expanded": boolean;
    onclick: () => void;
  }

  let {
    label,
    role = "menu",
    open = $bindable(false),
    above = false,
    align = "left",
    floating = false,
    content,
    class: rootClass = "",
    panelClass = "ui-panel",
    button,
    children,
  }: {
    label: string;
    role?: "menu" | "dialog";
    open?: boolean;
    /** Always opens above, for a button at the bottom of the page. */
    above?: boolean;
    /** The side it shares with the button; "right" becomes "left" when there is no room for it. */
    align?: "left" | "right";
    /** Lies over everything on the page and not inside the panel the button is in, which would cut
     * it off, such as the inspector. */
    floating?: boolean;
    /** Changes with what the panel shows, when that changes its size. */
    content?: unknown;
    class?: string;
    panelClass?: string;
    /** The button, and what else stands beside it: a press there is not a press outside. */
    button: Snippet<[Opener]>;
    children: Snippet;
  } = $props();

  /** The space from the button to the panel, and from the panel to the window's edge. */
  const GAP = 14;
  /** What a floating panel keeps to the sides of the window. */
  const EDGE = 8;

  let root: HTMLElement | undefined = $state();
  let panel: HTMLElement | undefined = $state();
  let up = $state(false);
  let leftEdge = $state(true);
  let left = $state(0);
  let top = $state(0);
  /** The most height the panel may take on the side it opens to. */
  let room = $state(0);

  // Before the browser paints, so the panel never shows in the wrong place.
  function place(): void {
    if (!root || !panel) return;
    const at = root.getBoundingClientRect();
    const below = window.innerHeight - at.bottom - GAP;
    const over = at.top - GAP;
    up = above || (below < panel.scrollHeight && over > below);
    room = Math.max(0, up ? over : below);
    leftEdge = align === "left" || at.right - GAP < panel.offsetWidth;
    if (!floating) return;
    const height = Math.min(panel.scrollHeight, room);
    left = Math.max(EDGE, Math.min(leftEdge ? at.left : at.right - panel.offsetWidth, window.innerWidth - panel.offsetWidth - EDGE));
    top = up ? at.top - 6 - height : at.bottom + 6;
  }

  $effect(() => {
    void content;
    if (floating && panel && !panel.matches(":popover-open")) panel.showPopover();
    place();
    if (!floating || !panel) return;
    // The button can move while it is open: the inspector scrolls, a quick bar follows its objects.
    let frame = requestAnimationFrame(function follow() {
      place();
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  });

  function closeOutside(e: PointerEvent): void {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  /** Escape is caught before the board sees it, so the selection stays. */
  function escape(e: KeyboardEvent): void {
    // The loupe over it goes first, and a dialog that a key opened over it.
    if (!open || e.key !== "Escape" || e.defaultPrevented || panel?.querySelector("[data-loupe]")) return;
    if (document.querySelector("dialog:modal") && !root?.closest("dialog:modal")) return;
    e.preventDefault();
    e.stopPropagation();
    dropTyped();
    open = false;
  }

  function arrows(e: KeyboardEvent): void {
    if (!open || role !== "menu" || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const items = [...(panel?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "ArrowDown" ? at + 1 : at < 0 ? items.length - 1 : at - 1 + items.length;
    items[next % items.length]?.focus();
  }
</script>

<svelte:window onpointerdowncapture={closeOutside} onkeydowncapture={escape} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class="ui-popup {rootClass}" bind:this={root} onkeydown={arrows}>
  {@render button({ "aria-haspopup": role, "aria-expanded": open, onclick: () => (open = !open) })}
  {#if open}
    <div class={["ui-popup-panel", panelClass, { up: up && !floating, right: !leftEdge && !floating, floating }]} {role} aria-label={label} bind:this={panel} popover={floating ? "manual" : undefined} style:max-height="{room}px" style:left={floating ? `${left}px` : undefined} style:top={floating ? `${top}px` : undefined}>
      {@render children()}
    </div>
  {/if}
</span>

<style>
  /* In :where, so that any class of the component around it wins. */
  :global(:where(.ui-popup)) {
    position: relative;
    display: inline-flex;
  }

  .ui-popup-panel {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 5;
    box-sizing: border-box;
    overflow-y: auto;
  }

  .ui-popup-panel.floating {
    position: fixed;
    inset: auto;
    margin: 0;
    border: 0;
  }

  .ui-popup-panel.right {
    right: 0;
    left: auto;
  }

  .ui-popup-panel.up {
    top: auto;
    bottom: calc(100% + 6px);
  }

  :global(:where(.ui-popup-panel[role="menu"])) {
    padding: 4px;
  }

  :global(:where(.ui-popup-panel [role^="menuitem"])) {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    width: 100%;
    height: 30px;
    padding: 0 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
  }

  :global(:where(.ui-popup-panel [role^="menuitem"]:is(:hover, :focus-visible))) {
    outline: none;
    background: var(--ui-hover);
  }

  :global(:where(.ui-popup-panel [role="separator"])) {
    display: block;
    height: 1px;
    margin: 4px 0;
    background: var(--ui-line);
  }
</style>
