<script lang="ts">
  // The overview map at the bottom right of the board (overview-map spec): a panel in which the engine draws the whole board
  // small, with the view as a rectangle, and moves the view with the pointer.
  import type { Engine } from "../engine";
  import { keepFocus } from "./keepFocus";
  import { takesPlace } from "./overBoard.svelte";
  import type { Rect } from "./placement";

  let { engine, at }: { engine: Engine; at: Rect } = $props();

  takesPlace(() => at);
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="overview ui-panel" role="img" aria-label="Overview map" style:left="{at.x}px" style:top="{at.y}px" style:width="{at.w}px" style:height="{at.h}px" onmousedown={keepFocus}>
  <div class="map" {@attach (element: HTMLElement) => engine.showOverview(element)}></div>
</div>

<style>
  .overview {
    position: absolute;
    box-sizing: border-box;
    padding: 4px;
  }

  .map {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 4px;
    background: var(--ui-board);
  }

  /* The rectangle, which the engine puts there. */
  .map :global(.view) {
    border: 1.5px solid var(--ui-accent);
    border-radius: 2px;
    background: color-mix(in srgb, var(--ui-accent) 8%, transparent);
  }
</style>
