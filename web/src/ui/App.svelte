<script lang="ts">
  import { onMount } from "svelte";
  import { createEngine, DEFAULT_STYLE, type Engine, type EngineState } from "../engine";
  import { loadPenSettings } from "./penSettings";
  import Toolbar from "./Toolbar.svelte";
  import TuningPanel from "./TuningPanel.svelte";
  import ZoomDisplay from "./ZoomDisplay.svelte";

  let board: HTMLDivElement | undefined = $state();
  let engine: Engine | undefined = $state();
  let zoom = $state(1);
  let engineState: EngineState = $state({
    tool: "pen",
    ...DEFAULT_STYLE,
    canUndo: false,
    canRedo: false,
    selection: { count: 0, onlyNotes: false },
  });
  const params = new URLSearchParams(location.search);
  const tuning = params.has("tune");

  onMount(() => {
    const created = createEngine(board!, loadPenSettings());
    engine = created;
    const stopView = created.onViewChange((view) => (zoom = view.zoom));
    const stopState = created.onStateChange((next) => (engineState = next));
    // For the browser tests in e2e/: the board's objects and the view, without reading pixels.
    if (params.has("test")) {
      let view = { x: 0, y: 0, zoom: 1 };
      created.onViewChange((next) => (view = next));
      Object.assign(window, {
        malzeit: { objects: () => created.getObjects(), selection: () => created.getSelection(), view: () => ({ ...view }) },
      });
    }
    return () => {
      stopView();
      stopState();
      created.destroy();
    };
  });
</script>

<div class="board" bind:this={board}></div>
{#if engine}
  <Toolbar {engine} state={engineState} />
{/if}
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
