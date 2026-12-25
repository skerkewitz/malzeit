<script lang="ts">
  // The popup of the inspector (inspector spec, "The popup of a row"): the choices for one row, to the left of the panel. It
  // knows nothing of what they are. It stays open while they are tried, and closes with Escape, with a press outside, or when whoever has the
  // row takes it away. It lies in the browser's top layer, but stands in the markup right after its row, so that Tab goes from the row through
  // the popup to the next row.
  import type { Snippet } from "svelte";
  import { ownKeys } from "./keepFocus";

  let {
    name,
    anchor,
    keyboard,
    onclose,
    children,
  }: {
    name: string;
    /** The row it belongs to. */
    anchor: HTMLElement;
    /** Opened with a key, so the first control gets the focus. */
    keyboard: boolean;
    onclose: () => void;
    children: Snippet;
  } = $props();

  /** The space to the inspector, and to the edges of the window. */
  const GAP = 8;

  let panel: HTMLElement | undefined = $state();
  let content: HTMLElement | undefined = $state();
  let left = $state(0);
  let top = $state(0);
  let room = $state(0);

  /** Where it stands beside its row, moved up as far as it has to be. Once open it moves only when it would leave the window, so that
   * nothing slips away under the pointer. */
  function place(from: number): void {
    if (!panel) return;
    const side = (anchor.closest("aside") ?? anchor).getBoundingClientRect().left;
    room = window.innerHeight - 2 * GAP;
    left = Math.max(GAP, side - GAP - panel.offsetWidth);
    top = Math.max(GAP, Math.min(from, window.innerHeight - GAP - Math.min(panel.scrollHeight, room)));
  }

  $effect(() => {
    if (!panel || !content) return;
    panel.showPopover();
    place(anchor.getBoundingClientRect().top);
    if (keyboard) content.querySelector<HTMLElement>('button:not(:disabled), input, [tabindex="0"]')?.focus();
    const sizes = new ResizeObserver(() => place(top));
    sizes.observe(content);
    // After the controls inside, whose own Escape comes first, such as that of a drag or of the loupe.
    window.addEventListener("keydown", escape, true);
    return () => {
      sizes.disconnect();
      window.removeEventListener("keydown", escape, true);
    };
  });

  /** Before the board sees the key, so that the selection stays. A field takes the first Escape for itself. */
  function escape(e: KeyboardEvent): void {
    if (e.key !== "Escape" || e.defaultPrevented || panel?.querySelector("[data-loupe]") || document.querySelector("dialog:modal")) return;
    const inside = !!panel?.contains(document.activeElement);
    if (inside && document.activeElement instanceof HTMLInputElement) return;
    e.preventDefault();
    e.stopPropagation();
    onclose();
    if (inside) anchor.focus();
  }

  /** A press on a row is that row's: it closes this popup or opens its own in place of it. */
  function pressed(e: PointerEvent): void {
    const target = e.target as Element;
    if (!panel?.contains(target) && !target.closest("[data-popup-row]")) onclose();
  }
</script>

<svelte:window onpointerdowncapture={pressed} onresize={() => place(top)} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="ui-panel ui-popup-panel popup" role="dialog" aria-label={name} tabindex="-1" popover="manual" bind:this={panel} onkeydown={ownKeys} style:left="{left}px" style:top="{top}px" style:max-height="{room}px">
  <div class="content" bind:this={content}>
    <h3 class="ui-title">{name}</h3>
    {@render children()}
  </div>
</div>

<style>
  .popup {
    position: fixed;
    inset: auto;
    width: 256px;
    margin: 0;
    overflow-y: auto;
    border: 0;
    outline: none;
  }

  .content {
    display: grid;
    gap: 10px;
    padding: 12px 14px 14px;
  }

  h3 {
    font-size: 12px;
  }

  .popup :global(.ui-segments button) {
    min-width: 0;
    height: 24px;
    padding: 0 3px;
  }

  /* A setting with its name on the left. */
  .popup :global(.setting) {
    display: grid;
    grid-template-columns: 54px minmax(0, 1fr);
    align-items: center;
    min-height: var(--ui-control);
  }

  .popup :global(.setting.top) {
    align-items: start;
  }

  .popup :global(.pair) {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .popup :global(button:focus-visible) {
    outline: 2px solid var(--ui-accent);
    outline-offset: 1px;
  }
</style>
