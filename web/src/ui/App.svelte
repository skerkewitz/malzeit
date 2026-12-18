<script lang="ts">
  import { onMount } from "svelte";
  import { createEngine, DEFAULT_STYLE, serializeBoard, type Engine, type EngineState } from "../engine";
  import { defaultName, download, EXTENSION } from "./files";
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
  /** The board's name: the last file opened or saved, without the extension. */
  let name: string | null = $state(null);

  /** Downloads the board (board-files spec, "Save to a file"). */
  function save(): void {
    if (!engine || engine.busy()) return;
    engine.finishWriting();
    name ??= defaultName(new Date());
    download(name + EXTENSION, serializeBoard(engine.getObjects()));
  }

  // In the capture phase, so the keys work while a field has the focus, before the browser
  // saves or opens a page of its own.
  function onKeyDown(e: KeyboardEvent): void {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    const key = e.key.toLowerCase();
    if (key !== "s") return;
    e.preventDefault();
    save();
  }
  const tuning = params.has("tune");

  onMount(() => {
    const created = createEngine(board!, loadPenSettings());
    engine = created;
    const stopView = created.onViewChange((view) => (zoom = view.zoom));
    const stopState = created.onStateChange((next) => (engineState = next));
    // For the browser tests in e2e/: the board's objects and the view, without reading pixels.
    if (params.has("test")) {
      let view = { x: 0, y: 0, zoom: 1 };
      let boardChanges = 0;
      created.onViewChange((next) => (view = next));
      created.onBoardChange(() => boardChanges++);
      Object.assign(window, {
        malzeit: {
          objects: () => created.getObjects(),
          selection: () => created.getSelection(),
          view: () => ({ ...view }),
          boardChanges: () => boardChanges,
        },
      });
    }
    return () => {
      stopView();
      stopState();
      created.destroy();
    };
  });
</script>

<svelte:window onkeydowncapture={onKeyDown} />
<div class="board" bind:this={board}></div>
{#if engine}
  <Toolbar {engine} state={engineState} onsave={save} />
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
