<script lang="ts">
  // The button for Zen Mode in the bottom left corner, and in Zen Mode, at the same place, the one that
  // leaves it: faint until it is pointed at, and then with its words (page-layout spec, "Zen Mode" and
  // "Leave Zen Mode"; ADR-6J3F3EKB). One element, so that the focus stays on it.
  import Button from "./Button.svelte";
  import { KEYS } from "./keys";

  let { on, onswitch }: { on: boolean; onswitch: () => void } = $props();
</script>

<div class={["zen ui-panel", { on }]}>
  <Button
    class="ui-icon-btn"
    tip={on ? undefined : { label: "Zen Mode", key: KEYS.zen, detail: "Only the board, to look at" }}
    name={on ? "Leave Zen Mode" : undefined}
    icon="zen"
    onclick={onswitch}
  >
    {#if on}<span class="words">Leave Zen Mode <kbd>Esc</kbd></span>{/if}
  </Button>
</div>

<style>
  .zen {
    position: absolute;
    left: 12px;
    bottom: 12px;
    padding: 3px;
  }

  .on {
    opacity: 0.4;
    transition: opacity 0.12s;
  }

  .on:hover,
  .on:has(:global(:focus-visible)) {
    opacity: 1;
  }

  .words {
    display: none;
  }

  .on:hover .words,
  .on:has(:global(:focus-visible)) .words {
    display: inline;
  }

  .on:hover :global(.ui-icon-btn),
  .on:has(:global(:focus-visible)) :global(.ui-icon-btn) {
    display: flex;
    align-items: center;
    gap: 6px;
    width: auto;
    padding: 0 8px 0 6px;
  }

  kbd {
    margin-left: 4px;
    color: var(--ui-text-2);
    font: inherit;
  }
</style>
