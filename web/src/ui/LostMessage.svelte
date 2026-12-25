<script lang="ts">
  // The message that the connection to the room is lost (rooms spec, "Losing the connection"), at the top of
  // the board as long as it is. It keeps off the controls (page-layout spec, "Where the message about a lost
  // connection shows" and "What the message about a lost connection gives way to").
  import { untrack } from "svelte";
  import { hierarchyPanel, takenPlaces, takesPlace } from "./overBoard.svelte";
  import { lostPlace, middleOf, type Size } from "./placement";

  let { viewing, area, top }: {
    /** Whether this is the viewing page or Zen Mode, in which nobody draws. */
    viewing: boolean;
    /** The size of the board's area. */
    area: Size;
    /** Its usual place, below the controls at the top. */
    top: number;
  } = $props();

  let w = $state(0);
  let h = $state(0);
  let y: number | null = $state(null);
  const middle = $derived(middleOf(w, area, hierarchyPanel.at));
  const own = takesPlace(() => (y === null ? null : { x: middle - w / 2, y, w, h }));

  $effect(() => {
    // Not laid out yet.
    if (!w) return;
    y = lostPlace({ w, h }, area, top, takenPlaces(own), untrack(() => y), middle);
  });
</script>

<span class="lost" role="status" style:left="{middle}px" style:top="{y ?? top}px" bind:offsetWidth={w} bind:offsetHeight={h}>{viewing ? "Connection lost. The board is up to date again when it is back." : "Connection lost. Keep drawing: your changes are sent when it is back."}</span>

<style>
  .lost {
    position: absolute;
    transform: translateX(-50%);
    padding: 6px 12px;
    border-radius: var(--ui-panel-radius);
    background: var(--ui-warning);
    box-shadow: var(--ui-shadow);
    font: var(--ui-font);
    box-sizing: border-box;
    width: max-content;
    max-width: calc(100% - 24px);
    /* People go on drawing, also where it lies. */
    pointer-events: none;
  }
</style>
