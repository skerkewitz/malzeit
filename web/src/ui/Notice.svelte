<script lang="ts">
  // A short message at the bottom of the board, such as why a file was not opened
  // (board-files and board-storage specs). It goes after a while or with its close button.
  // It keeps off the quick bars and the lines of keys (page-layout spec, "Where a notice shows").
  import { untrack } from "svelte";
  import { bands, hierarchyPanel, takenPlaces } from "./overBoard.svelte";
  import { middleOf, noticePlace, NOTICE_USUAL, type Size } from "./placement";
  import { tooltip } from "./tooltip.svelte";

  let { message, area, ondismiss }: { message: string; /** The size of the board's area. */ area: Size; ondismiss: () => void } = $props();

  $effect(() => {
    void message;
    const timer = setTimeout(ondismiss, 8000);
    return () => clearTimeout(timer);
  });

  let w = $state(0);
  let h = $state(0);
  let space = $state(NOTICE_USUAL);
  let placed: string | null = null;
  const middle = $derived(middleOf(w, area, hierarchyPanel.at));

  $effect(() => {
    // Not laid out yet.
    if (!w) return;
    // A new message starts at the usual place.
    const now = placed === message ? untrack(() => space) : null;
    placed = message;
    space = noticePlace({ w, h }, area, bands.top, takenPlaces(), now, middle);
  });
</script>

<div class="notice" role="alert" style:left="{middle}px" style:bottom="{space}px" bind:offsetWidth={w} bind:offsetHeight={h}>
  <span>{message}</span>
  <button type="button" aria-label="Dismiss" {@attach tooltip(() => ({ label: "Dismiss" }))} onclick={ondismiss}>×</button>
</div>

<style>
  .notice {
    position: absolute;
    transform: translateX(-50%);
    width: max-content;
    box-sizing: border-box;
    max-width: min(560px, calc(100% - 48px));
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 8px 10px 16px;
    border-radius: 8px;
    background: var(--ui-menu);
    color: var(--ui-menu-text);
    font-size: 14px;
    box-shadow: var(--ui-menu-shadow);
  }

  button {
    border: none;
    background: none;
    color: inherit;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
  }
</style>
