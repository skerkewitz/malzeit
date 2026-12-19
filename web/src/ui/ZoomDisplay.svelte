<script lang="ts">
  // The zoom, with a step out and in; a click on the percentage sets it back to 100%.
  import Icon from "./Icon.svelte";

  let { zoom, onreset, onstep }: { zoom: number; onreset: () => void; onstep: (direction: 1 | -1) => void } = $props();
</script>

<div class="zoom">
  <button type="button" class="step" title="Zoom out" aria-label="Zoom out" onclick={() => onstep(-1)}><Icon name="minus" size={14} /></button>
  <button type="button" class="value" title="Reset to 100%" onclick={onreset}>{Math.round(zoom * 100)}%</button>
  <button type="button" class="step" title="Zoom in" aria-label="Zoom in" onclick={() => onstep(1)}><Icon name="plus" size={14} /></button>
</div>

<style>
  .zoom {
    display: flex;
    align-items: center;
  }

  button {
    display: grid;
    place-items: center;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--ui-text);
    font: var(--ui-font);
    cursor: pointer;
  }

  button:hover {
    background: var(--ui-hover);
  }

  .step {
    width: 22px;
    color: var(--ui-text-2);
  }

  .value {
    min-width: 42px;
    padding: 0 4px;
    font-variant-numeric: tabular-nums;
  }
</style>
