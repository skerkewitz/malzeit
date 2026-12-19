<script lang="ts">
  import { onMount } from "svelte";
  import {
    createEngine,
    DEFAULT_STYLE,
    parseBoard,
    serializeBoard,
    type Background,
    type BoardError,
    type Engine,
    type EngineState,
  } from "../engine";
  import ExportDialog, { type ExportAction } from "./ExportDialog.svelte";
  import Inspector, { INSPECTOR_STRIP, INSPECTOR_WIDTH, loadCollapsed, saveCollapsed } from "./Inspector.svelte";
  import SourceEditor from "./SourceEditor.svelte";
  import { boardBlob, boardName, defaultName, download, EXTENSION } from "./files";
  import Notice from "./Notice.svelte";
  import ReplaceDialog from "./ReplaceDialog.svelte";
  import { BoardKeeper, restoreBoard } from "./storage";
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
    diagram: null,
  });
  const params = new URLSearchParams(location.search);
  /** The board's name: the last file opened or saved, without the extension. */
  let name: string | null = $state(null);
  /** Whether the board changed after it was last saved or opened (board-files spec). */
  let unsaved = $state(false);
  /** The question before replacing unsaved changes, while it is asked. */
  let asking: { fileName: string; answer: (replace: boolean) => void } | null = $state(null);
  /** Whether the inspector is folded to a strip, as on the last visit (inspector spec). */
  let collapsed = $state(loadCollapsed());
  $effect(() => saveCollapsed(collapsed));
  /** The diagram whose source editor is open. */
  let editorFor: string | null = $state(null);
  /** Whether the export dialog is open. */
  let exporting = $state(false);
  /** The background of exported images, kept for the page visit (board-export spec). */
  let background: Background = $state("white");
  // Writing images to the clipboard needs a secure context, such as localhost (board-export
  // spec, "Copy image").
  const canCopyImage =
    window.isSecureContext && typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function";

  $effect(() => {
    document.title = (unsaved ? "\u2022 " : "") + (name === null ? "malzeit" : `${name} \u00b7 malzeit`);
  });

  let refusedShown = false;
  const keeper = new BoardKeeper(
    () => ({ objects: engine!.getObjects(), name, unsaved, view: engine!.getView() }),
    () => {
      // Once per page visit (board-storage spec, "When the browser cannot keep the board").
      if (refusedShown) return;
      refusedShown = true;
      message = "This browser does not keep the board. Save it to a file to keep it.";
    },
  );

  // Fires on reload and on closing the tab: the board is written at once, with a text or note
  // that is still open (board-storage spec, "Kept without delay").
  function onPageHide(): void {
    engine?.finishWriting();
    keeper.flush();
  }

  function askToReplace(fileName: string): Promise<boolean> {
    return new Promise((resolve) => {
      asking = {
        fileName,
        answer: (replace) => {
          asking = null;
          resolve(replace);
        },
      };
    });
  }

  /** Downloads the board (board-files spec, "Save to a file"). */
  function save(): void {
    if (!engine || engine.busy()) return;
    engine.finishWriting();
    name ??= defaultName(new Date());
    download(name + EXTENSION, boardBlob(serializeBoard(engine.getObjects())));
    unsaved = false;
    keeper.changed();
  }

  let fileInput: HTMLInputElement | undefined = $state();
  let message: string | null = $state(null);

  const REFUSED: Record<BoardError, string> = {
    "not-malzeit": "This file is not a malzeit board, so it was not opened.",
    newer: "A newer version of malzeit wrote this file. Update malzeit to open it.",
    invalid: "This file holds something malzeit cannot draw, so it was not opened.",
  };

  /** Lets the user pick a file to open (board-files spec, "Open a file"). */
  function chooseFile(): void {
    if (!engine || engine.busy() || !fileInput) return;
    engine.finishWriting();
    fileInput.value = "";
    fileInput.click();
  }

  async function open(file: File): Promise<void> {
    if (!engine || engine.busy() || asking || exporting) return;
    const result = parseBoard(await file.text());
    if ("error" in result) {
      message = REFUSED[result.error];
      return;
    }
    // An empty board has nothing to lose.
    if (unsaved && engine.getObjects().length > 0 && !(await askToReplace(file.name))) return;
    if (engine.busy()) return;
    engine.load(result.objects);
    engine.showAll();
    name = boardName(file.name);
    unsaved = false;
    keeper.changed();
  }

  /** Opens the export dialog, or says that there is nothing to export (board-export spec). */
  function openExport(): void {
    if (!engine || engine.busy() || asking || exporting) return;
    engine.finishWriting();
    if (engine.getObjects().length === 0) {
      message = "The board is empty, so there is nothing to export.";
      return;
    }
    exporting = true;
  }

  function exportAs(action: ExportAction | null): void {
    exporting = false;
    const image = action && engine?.exportImage(action === "svg" ? "svg" : "png", background);
    if (!image) return;
    if (action === "copy") {
      // The promise goes to the clipboard at once, inside the click (Safari asks for that).
      navigator.clipboard.write([new ClipboardItem({ "image/png": image })]).then(
        () => (message = "Image copied."),
        () => (message = "The browser did not allow copying the image."),
      );
      return;
    }
    const fileName = `${name ?? defaultName(new Date())}.${action}`;
    image.then(
      (blob) => download(fileName, blob),
      () => (message = "The browser could not draw the image."),
    );
  }

  function onFileChosen(): void {
    const file = fileInput?.files?.[0];
    if (file) void open(file);
  }

  const carriesFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files") ?? false;

  // A file dropped anywhere on the page opens, instead of the browser showing it.
  function onDragOver(e: DragEvent): void {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = "copy";
  }

  function onDrop(e: DragEvent): void {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    const file = e.dataTransfer!.files[0];
    if (file) void open(file);
  }

  // In the capture phase, so the keys work while a field has the focus, before the browser
  // saves or opens a page of its own.
  function onKeyDown(e: KeyboardEvent): void {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (e.shiftKey ? key !== "e" : key !== "s" && key !== "o") return;
    e.preventDefault();
    // A dialog waits for its answer first.
    if (asking || exporting || editorFor) return;
    if (key === "e") openExport();
    else if (key === "s") save();
    else chooseFile();
  }
  const tuning = params.has("tune");

  onMount(() => {
    const created = createEngine(board!, loadPenSettings());
    engine = created;
    const kept = restoreBoard();
    if (kept) {
      created.load(kept.objects);
      created.setView(kept.view);
      name = kept.name;
      unsaved = kept.unsaved;
      keeper.claim();
    }
    const stopView = created.onViewChange((view) => {
      zoom = view.zoom;
      keeper.viewChanged();
    });
    const stopState = created.onStateChange((next) => (engineState = next));
    const stopEditor = created.onOpenSourceEditor((id) => (editorFor = id));
    const stopBoard = created.onBoardChange(() => {
      unsaved = true;
      keeper.changed();
    });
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
          diagramState: (id: string) => created.diagramState(id),
        },
      });
    }
    return () => {
      stopView();
      stopState();
      stopBoard();
      stopEditor();
      created.destroy();
    };
  });
</script>

<svelte:window onkeydowncapture={onKeyDown} ondragover={onDragOver} ondrop={onDrop} onpagehide={onPageHide} />
<!-- The board, with its toolbar and zoom display, takes the window beside the inspector. -->
<div class="stage" style:right="{collapsed ? INSPECTOR_STRIP : INSPECTOR_WIDTH}px">
  <div class="board" bind:this={board}></div>
  {#if engine}
    <Toolbar {engine} state={engineState} onsave={save} onopen={chooseFile} onexport={openExport} ondiagram={() => engine?.insertDiagram()} />
  {/if}
  <ZoomDisplay {zoom} onreset={() => engine?.resetZoom()} />
</div>
{#if engine}
  <Inspector {engine} diagram={engineState.diagram} bind:collapsed oneditor={(id) => (editorFor = id)} />
{/if}
{#if engine && editorFor}
  <SourceEditor
    {engine}
    id={editorFor}
    error={engineState.diagram?.id === editorFor ? engineState.diagram.error : null}
    onclose={() => (editorFor = null)}
  />
{/if}
<input class="file" type="file" accept=".malzeit" tabindex="-1" aria-hidden="true" bind:this={fileInput} onchange={onFileChosen} />
{#if asking}
  <ReplaceDialog fileName={asking.fileName} onanswer={asking.answer} />
{/if}
{#if exporting}
  <ExportDialog selected={engineState.selection.count} bind:background canCopy={canCopyImage} onanswer={exportAs} />
{/if}
{#if message}
  <Notice {message} ondismiss={() => (message = null)} />
{/if}
{#if tuning && engine}
  <TuningPanel {engine} />
{/if}

<style>
  .stage {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
  }

  .board {
    position: absolute;
    inset: 0;
  }

  .file {
    display: none;
  }
</style>
