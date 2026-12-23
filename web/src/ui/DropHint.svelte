<script lang="ts">
  // What a drop will do, beside the pointer while files are dragged over the page, with an edge around
  // the board when all of it will be replaced (board-files spec, "Say what a drop will do").
  import type { DropHint } from "./dropHint";

  let { hint, x, y }: { hint: DropHint; x: number; y: number } = $props();

  let width = $state(0);
  /** Beside the pointer, and to its left where the window ends. */
  let left = $derived(x + 16 + width > innerWidth - 8 ? Math.max(8, x - 16 - width) : x + 16);
  let top = $derived(Math.min(y + 20, innerHeight - 40));
</script>

{#if hint.board}<div class="edge"></div>{/if}
<div class="hint" role="status" bind:offsetWidth={width} style:left="{left}px" style:top="{top}px">{hint.text}</div>

<style>
  /* Neither takes the pointer, so that the drop goes to what is below. */
  .edge,
  .hint {
    position: fixed;
    z-index: 7;
    pointer-events: none;
  }

  .edge {
    inset: 0;
    border: 3px solid var(--ui-accent);
  }

  .hint {
    padding: 6px 10px;
    border-radius: var(--ui-radius);
    background: var(--ui-menu);
    color: var(--ui-menu-text);
    font: var(--ui-font);
    white-space: nowrap;
    box-shadow: var(--ui-menu-shadow);
  }
</style>
