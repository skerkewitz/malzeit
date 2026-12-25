<script lang="ts">
  // Zoom out, the zoom that goes back to 100% on a click, and zoom in (navigation spec): in the bar at
  // the bottom left, where `children` are the other buttons for the view, and large enough for a finger on the viewing page.
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";

  let { zoom, onreset, onstep, large = false, children }: { zoom: number; onreset: () => void; onstep: (direction: 1 | -1) => void; large?: boolean; children?: Snippet } = $props();
</script>

<div class={["zoom ui-panel", { large }]} role="group" aria-label="Zoom">
  <Button class="ui-icon-btn" tip={{ label: "Zoom out" }} icon="minus" iconSize={large ? 20 : 14} onclick={() => onstep(-1)} />
  <Button class="value" tip={{ label: "Reset to 100%" }} text="{Math.round(zoom * 100)}%" onclick={onreset} />
  <Button class="ui-icon-btn" tip={{ label: "Zoom in" }} icon="plus" iconSize={large ? 20 : 14} onclick={() => onstep(1)} />
  {@render children?.()}
</div>

<style>
  .zoom {
    display: flex;
    align-items: center;
    gap: 1px;
    padding: 3px;
  }

  .zoom :global(.ui-icon-btn) {
    color: var(--ui-text-2);
  }

  .zoom :global(.value) {
    min-width: 46px;
    height: var(--ui-control);
    padding: 0 4px;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  .zoom :global(.value:hover) {
    background: var(--ui-hover);
  }

  .large {
    --ui-control: 44px;
    font-size: 15px;
  }

  .large :global(.value) {
    min-width: 60px;
  }
</style>
