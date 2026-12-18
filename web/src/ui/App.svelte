<script lang="ts">
  import { onMount } from "svelte";
  import { createEngine, type Engine } from "../engine";
  import { loadPenSettings } from "./penSettings";
  import TuningPanel from "./TuningPanel.svelte";
  import ZoomDisplay from "./ZoomDisplay.svelte";

  let board: HTMLDivElement | undefined = $state();
  let engine: Engine | undefined = $state();
  let zoom = $state(1);
  const tuning = new URLSearchParams(location.search).has("tune");

  onMount(() => {
    const created = createEngine(board!, loadPenSettings());
    engine = created;
    const stop = created.onViewChange((view) => (zoom = view.zoom));
    return () => {
      stop();
      created.destroy();
    };
  });
</script>

<div class="board" bind:this={board}></div>
<ZoomDisplay {zoom} onreset={() => engine?.resetZoom()} />
{#if tuning && engine}
  <TuningPanel {engine} />
{/if}

<style>
  .board {
    position: absolute;
    inset: 0;
  }
</style>
