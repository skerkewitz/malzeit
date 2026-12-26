<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import {
    createEngine,
    FORMAT_VERSION,
    notForBoard,
    keyOf,
    takesTyping,
    PICTURE_FILE_TYPES,
    DEFAULT_ABOUT,
    DEFAULT_PALETTE,
    DEFAULT_STYLE,
    boardData,
    fileText,
    isMindmap,
    newBoard,
    parseBoard,
    type AboutEntry,
    type Background,
    type BoardError,
    type Engine,
    type Area,
    type BoardEntry,
    type EngineState,
    type KeyId,
    type SearchState,
    type ShownHint,
    type TextConflict,
  } from "../engine";
  import ExportDialog, { type ExportAction } from "./ExportDialog.svelte";
  import Inspector, { INSPECTOR_STRIP, INSPECTOR_WIDTH, loadCollapsed, saveCollapsed } from "./Inspector.svelte";
  import { onPaletteChange, showPalette } from "./boardPalette.svelte";
  import BottomBar, { BOTTOM_LEFT, TIGHT } from "./BottomBar.svelte";
  import DropHintLabel from "./DropHint.svelte";
  import { dropHint, type DropHint } from "./dropHint";
  import ConnectMenu from "./ConnectMenu.svelte";
  import QuickBar from "./QuickBar.svelte";
  import ConfirmDialog from "./ConfirmDialog.svelte";
  import { DRAFT_KEPT, drafts } from "./sourceDrafts";
  import SourceEditor from "./SourceEditor.svelte";
  import { boardBlob, boardName, defaultName, download, EXTENSION } from "./files";
  import { drawnFlowchart } from "./drawnNodes";
  import { flowchartNotice } from "./flowchartNotice";
  import Notice from "./Notice.svelte";
  import { styleKey, type StyleAction } from "./copiedStyle";
  import StyleParts from "./StyleParts.svelte";
  import { coversPage } from "./Popup.svelte";
  import DescriptionDialog from "./DescriptionDialog.svelte";
  import ReplaceDialog from "./ReplaceDialog.svelte";
  import TextConflictDialog from "./TextConflictDialog.svelte";
  import LinkDialog from "./LinkDialog.svelte";
  import MeaningsDialog from "./MeaningsDialog.svelte";
  import ShortcutsDialog from "./ShortcutsDialog.svelte";
  import NameDialog from "./NameDialog.svelte";
  import RoomGoneDialog from "./RoomGoneDialog.svelte";
  import OutdatedDialog from "./OutdatedDialog.svelte";
  import OverviewMap from "./OverviewMap.svelte";
  import { BoardKeeper, forgetRoom, keepRoom, keptPictures, restoreBoard, roomKey } from "./storage";
  import { PictureStore } from "./pictureStore";
  import { RoomController, type RoomState } from "../room/controller";
  import { loadName, roomIdFromPath, saveName } from "../room/requests";
  import { SseTransport } from "../room/transport";
  import { leftOutText } from "./leftOut";
  import { loadPenSettings } from "./penSettings";
  import { loadPictureSettings } from "./pictureSettings";
  import { loadKeepFirst, loadKeepTool, loadKeyHints, loadOverview, loadSnapToObjects, saveKeepFirst, saveKeepTool, saveKeyHints, saveOverview, saveSnapToObjects } from "./switches";
  import { loadRecognizing, loadTuning, saveRecognizing } from "./recognition";
  import { bands, overviewMap, searchPanel } from "./overBoard.svelte";
  import { BANDS, dockPlace, findPlace, mapPlace, MARGIN, ROW_TOP, SECOND_LINE, topPlace } from "./placement";
  import Toolbar from "./Toolbar.svelte";
  import ToolRow from "./ToolRow.svelte";
  import TuningPanel from "./TuningPanel.svelte";
  import { provideLoupe } from "./Loupe.svelte";
  import LostMessage from "./LostMessage.svelte";
  import MainMenu from "./MainMenu.svelte";
  import HierarchyPanel from "./HierarchyPanel.svelte";
  import SearchPanel from "./SearchPanel.svelte";
  import { nextZoom } from "./zoomSteps";
  import ViewingPage from "./ViewingPage.svelte";
  import ZenButton from "./ZenButton.svelte";
  import { tipAt } from "./tooltip.svelte";
  import { HINT_KEYS, KEYS, keyLabel } from "./keys";
  import KeyLine from "./KeyLine.svelte";

  let board: HTMLDivElement | undefined = $state();
  let engine: Engine | undefined = $state();
  provideLoupe((x, y, reach) => engine?.pixelsAt(x, y, reach) ?? null);
  // Live shape recognition, kept in the browser (shape-recognition spec).
  let recognizing = $state(loadRecognizing());

  function toggleRecognition(): void {
    recognizing = !recognizing;
    engine?.setRecognition({ on: recognizing });
    saveRecognizing(recognizing);
  }
  // The keys of what the user is doing now (key-hints spec), and whether they show.
  let hints: ShownHint[] = $state.raw([]);
  let keyHints = $state(loadKeyHints());
  /** Whether the last press was a finger's, which has no keys. */
  let byTouch = $state(false);
  const shownHints = $derived(byTouch ? [] : hints.filter((h) => keyHints || h.always).map((h) => ({ ...h, keys: h.keys.map((key) => HINT_KEYS[key]) })));

  let zoom = $state(1);

  /** Shows the whole board or the selection; a view the user chose ends following someone. */
  function show(what: "showAll" | "showSelection"): void {
    if (!engine || engine.busy() || (what === "showSelection" && !engineState.selection.count)) return;
    engine[what]();
    if (room.following) rooms.follow(null);
  }

  /** Zooms to the next step out or in, around the middle of the board, as the wheel does. */
  function zoomStep(direction: 1 | -1): void {
    if (!engine || !board) return;
    const view = engine.getView();
    const next = nextZoom(view.zoom, direction);
    const cx = board.clientWidth / 2;
    const cy = board.clientHeight / 2;
    engine.setView({ zoom: next, x: view.x + cx / view.zoom - cx / next, y: view.y + cy / view.zoom - cy / next });
    // A view the user chose ends following someone, as the wheel and Reset do.
    if (room.following) rooms.follow(null);
  }
  let engineState: EngineState = $state({
    tool: "pen",
    ...DEFAULT_STYLE,
    snapToObjects: loadSnapToObjects(),
    keepFirst: loadKeepFirst(),
    keepTool: loadKeepTool(),
    grid: { on: false, step: 20 },
    palette: DEFAULT_PALETTE,
    about: DEFAULT_ABOUT,
    canUndo: false,
    canRedo: false,
    selection: { count: 0, onlyNotes: false, onlyFrames: false, contents: false, partOfGroup: false, strokes: false, locked: false, groupable: false, grouped: false, alignable: 0, rotatable: false },
    diagram: null,
    diagramLook: null,
    image: null,
    frame: null,
    lastPicture: null,
    offeredArrow: null,
    styleCopied: false,
    connecting: null,
  });
  const params = new URLSearchParams(location.search);
  /** The board's name: the last file opened or saved, without the extension. */
  let name: string | null = $state(null);
  /** Whether the board changed after it was last saved or opened (board-files spec). */
  let unsaved = $state(false);
  /** The question before replacing unsaved changes, while it is asked. */
  let asking: { fileName: string; forEveryone: boolean; answer: (replace: boolean) => void } | null = $state(null);
  /** Whether the inspector is folded to a strip, as on the last visit (inspector spec). */
  let collapsed = $state(loadCollapsed());
  $effect(() => saveCollapsed(collapsed));
  /** The diagram whose source editor is open, where it was on screen then, to open beside it, and where
   * the double-click was that opened it. */
  let source: { id: string; near: Area | null; at: { x: number; y: number } | null } | null = $state.raw(null);
  let sourceEditor: SourceEditor | undefined = $state();

  function openEditor(id: string, at: { x: number; y: number } | null = null): void {
    if (source?.id === id) {
      sourceEditor?.focus();
      return;
    }
    // Closes the one of another diagram.
    engine?.finishWriting();
    // The editor says it itself.
    if (message === DRAFT_KEPT && drafts.has(id)) message = null;
    if (engineState.diagram?.id !== id) engine?.select([id]);
    source = { id, near: engine?.boxOf([id]) ?? null, at };
  }

  /** The source editor closed, whatever closed it. */
  function editorClosed(id: string): void {
    source = null;
    if (drafts.has(id) && engine?.objectsOf([id]).length) message = DRAFT_KEPT;
  }

  /** The mind map edited on the board, and where the double-click was that opened it. */
  let mindmap: { id: string; start: { x: number; y: number } | null } | null = $state.raw(null);
  let mindmapEditor: { history(step: () => void): void } | undefined = $state();
  /** The editor comes with Mermaid's parser, so it is loaded once a mind map is selected. */
  const loadMindmapEditor = () => import("./MindmapEditor.svelte");
  $effect(() => {
    if (engineState.diagram && isMindmap(engineState.diagram.source)) void loadMindmapEditor();
  });

  /** Opens the mind map editor, or the source editor for a source that has an error or is too long. */
  function openMindmap(id: string, start: { x: number; y: number } | null = null): void {
    engine?.finishWriting();
    if (engineState.diagram?.id !== id) engine?.select([id]);
    if (engineState.diagram?.id !== id || engineState.diagram.error || drafts.has(id)) openEditor(id, start);
    else mindmap = { id, start };
  }

  /** The editor of a diagram that was double-clicked or inserted. */
  function openDiagram(id: string, start: { x: number; y: number } | null): void {
    types = false;
    if (source?.id !== id && engineState.diagram?.id === id && isMindmap(engineState.diagram.source)) openMindmap(id, start);
    else openEditor(id, start);
  }

  /** Undo or redo from the page's buttons; the mind map editor finishes its own edits first. */
  function inHistory(step: () => void): void {
    if (mindmapEditor) mindmapEditor.history(step);
    else step();
  }

  /** Whether the diagram types are open below the toolbar (tool-selection spec). */
  let types = $state(false);
  const tool = $derived(engineState.tool);
  $effect(() => {
    // A tool picked by its key closes it too.
    void tool;
    types = false;
  });
  function closeTypesOnKey(e: KeyboardEvent): void {
    if (!types || e.key !== "Escape" || e.repeat || coversPage() || (e.target instanceof Element && e.target.closest("dialog"))) return;
    e.preventDefault();
    e.stopPropagation();
    types = false;
  }
  function closeTypesOnPress(e: PointerEvent): void {
    if (e.target instanceof Element && e.target.closest(".board, .mindmap")) types = false;
  }
  /** Whether the main input is a finger: then the page is for looking (page-layout spec, "The viewing
   * page"; ADR-6J0Z7ER7). It can change while the page is open, as with a mouse at a tablet. */
  const mainInput = new MediaQuery("(pointer: coarse)");
  const viewing = $derived(mainInput.current);
  /** Zen Mode: this person's page shows only the board, to look at (page-layout spec, "Zen Mode"; ADR-6J3F3EKB). */
  let zen = $state(false);
  /** Zen Mode waits for the answer which of two texts to keep. */
  let zenWaits = false;
  /** Whether the board is only looked at, for either reason. */
  const looking = $derived(viewing || zen);

  function switchZen(): void {
    if (zen) {
      zen = false;
      return;
    }
    if (!engine || engine.busy() || document.querySelector("dialog:modal")) return;
    // A field of the inspector, or the name, gives what was typed.
    if (takesTyping(document.activeElement)) (document.activeElement as HTMLElement).blur();
    inHistory(beginZen);
  }

  /** Ends what is open, as a click beside it does, and then takes the controls away. */
  function beginZen(): void {
    engine?.finishWriting();
    zenWaits = conflict !== null;
    if (!zenWaits && !viewing) zen = true;
  }

  /** What a key of the page does; in Zen Mode only those that leave it or move the view. */
  const pageKeys: Partial<Record<KeyId, { does: () => void; zen?: true }>> = {
    zen: { does: switchZen, zen: true },
    showAll: { does: () => show("showAll"), zen: true },
    showSelection: { does: () => show("showSelection") },
    overview: { does: toggleOverview },
    shortcuts: { does: openShortcuts },
  };

  /** The keys of the page but those for files and styles, and in Zen Mode Escape: after fields, menus and editors
   * had the key. */
  function onPageKey(e: KeyboardEvent): void {
    if (viewing || e.repeat || e.defaultPrevented || takesTyping(e.target as Element | null)) return;
    const id = keyOf(e, "board");
    const key = id && pageKeys[zen && id === "leave" ? "zen" : id];
    if (!key || (zen && !key.zen) || engine?.busy()) return;
    e.preventDefault();
    key.does();
  }

  $effect(() => {
    const [current, on, inZen] = [engine, looking, !viewing && zen];
    if (viewing) zen = false;
    untrack(() => current?.setViewOnly(on, inZen));
    if (!on) return;
    source = null;
    mindmap = null;
    choosingFor = null;
    types = false;
  });
  /** The size of the board's area, for the quick bar. */
  let stageWidth = $state(0);
  let stageHeight = $state(0);
  const area = $derived({ w: stageWidth, h: stageHeight });
  /** The widths of the controls at the top, for their places (page-layout spec, "The controls at the top
   * keep clear of each other"). */
  let toolsWidth = $state(0);
  let nameWidth = $state(0);
  let inspectorWidth = $state(0);
  let namingBoard = $state(false);
  const atTop = $derived(topPlace(stageWidth, toolsWidth, nameWidth, collapsed ? inspectorWidth : 0, namingBoard));
  const lowered = $derived(!looking && atTop.second ? SECOND_LINE : 0);
  let rowWidth = $state(0);
  let rowHeight = $state(0);
  /** Where the message about a lost connection goes: below the toolbar and its row, in Zen Mode at the edge. */
  const messageTop = $derived(zen ? 12 : viewing || !rowHeight ? BANDS.top + lowered : ROW_TOP + lowered + rowHeight + 10);
  $effect.pre(() => {
    bands.top = BANDS.top + lowered;
  });
  /** Whether the overview map is on, as on the last visit (overview-map spec), and where it is. */
  let overview = $state(loadOverview());
  let bottomWidth = $state(0);
  /** The search on the board while it is open (board-search spec), and where its panel is. */
  let search: SearchState | null = $state.raw(null);
  let searchField: { focus(): void } | undefined = $state();
  const searchAt = $derived(search && !looking ? findPlace(area, lowered, atTop.x + toolsWidth / 2, { w: rowWidth, h: rowHeight }) : null);
  const mapAt = $derived(overview && !looking && bottomWidth ? mapPlace(area, BOTTOM_LEFT + bottomWidth, Math.max(messageTop, searchAt ? searchAt.y + searchAt.h + MARGIN : 0)) : null);
  /** Where the hierarchy panel is docked: below the panel of the search, or where that would be. */
  const dockAt = $derived(dockPlace(area, searchAt ? searchAt.y + searchAt.h + MARGIN : findPlace(area, lowered, atTop.x + toolsWidth / 2, { w: rowWidth, h: rowHeight }).y, mapAt));
  $effect.pre(() => {
    overviewMap.at = mapAt;
    searchPanel.at = searchAt;
    // Zen Mode has no controls, and links on the board work there too.
    engine?.search.setCovered({ ...(looking ? { top: 0, bottom: 0 } : bands), panel: searchAt ?? { x: 0, y: 0, w: 0, h: 0 }, map: mapAt });
  });

  /** Opens the search on the board, or goes back into its field. What is being written or edited ends as with a press elsewhere. */
  function openSearch(): void {
    if (!engine || looking || engine.busy()) return;
    if (takesTyping(document.activeElement)) (document.activeElement as HTMLElement).blur();
    inHistory(beginSearch);
  }

  /** The search waits for the answer which of two texts to keep. */
  let searchWaits = false;
  function beginSearch(): void {
    engine?.finishWriting();
    mindmap = null;
    choosingFor = null;
    searchWaits = conflict !== null;
    if (searchWaits) return;
    engine?.search.begin();
    searchField?.focus();
  }

  function toggleOverview(): void {
    if (engine?.busy()) return;
    overview = !overview;
    saveOverview(overview);
  }
  /** Whether the export dialog is open. */
  let exporting = $state(false);
  /** Whether the help on what shapes and words mean is open. */
  let explaining = $state(false);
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
  const currentBoard = () => ({ objects: engine!.getEntries(), name, unsaved, view: engine!.getView() });
  const onRefused = () => {
    // Once per page visit (board-storage spec, "When the browser cannot keep the board").
    if (refusedShown) return;
    refusedShown = true;
    message = "This browser does not keep the board. Save it to a file to keep it.";
  };
  /** The pictures of the kept boards, in IndexedDB. */
  const pictureStore = new PictureStore(onRefused);
  /** After a board is kept: its pictures go to the store too, all again when the board has
   * just become this tab's (design of add-images, "Browser storage"). */
  const keepPictures = (objects: BoardEntry[], became: boolean) => {
    if (!engine) return;
    const names = objects.flatMap((o) => (o.type === "image" ? [o.picture] : []));
    for (const picture of engine.pictures.pick(names)) void pictureStore.put(picture, became);
  };

  // --- rooms (rooms, shared-board and presence specs) ------------------------------------

  /** The question for a screen name, while it is asked. */
  let naming: { purpose: "share" | "join"; answer: (name: string | null) => void } | null = $state(null);
  /** The links to send, while the link dialog is open. */
  let links: string[] | null = $state(null);
  /** A text the user finished that would replace someone else's: the question which to keep. */
  let conflict: TextConflict | null = $state(null);
  /** The question before a new board or a new room, while it is asked. */
  let confirming: { title: string; text: string; confirm: string; answer: (yes: boolean) => void } | null = $state(null);

  /** The name the next save would use, for the empty name field; it takes the time again
   * each time the name is emptied. */
  const placeholder = $derived(name === null ? defaultName(new Date()) : "");

  function confirmFirst(title: string, text: string, confirm: string): Promise<boolean> {
    return new Promise((resolve) => {
      confirming = {
        title,
        text,
        confirm,
        answer: (yes) => {
          confirming = null;
          resolve(yes);
        },
      };
    });
  }

  function askName(purpose: "share" | "join"): Promise<string | null> {
    return new Promise((resolve) => {
      naming = {
        purpose,
        answer: (screenName) => {
          naming = null;
          if (screenName) saveName(screenName);
          resolve(screenName);
        },
      };
    });
  }

  /** Sharing, joining and leaving; the page shows what its state says. */
  const rooms = new RoomController({
    engine: () => engine!,
    boards: {
      own: new BoardKeeper(currentBoard, onRefused, undefined, keepPictures),
      forRoom: (id) => {
        keepRoom(id);
        return new BoardKeeper(currentBoard, onRefused, roomKey(id), keepPictures);
      },
      restoreOwn: () => restoreBoard(),
      restoreRoom: (id) => restoreBoard(roomKey(id)),
      forgetRoom,
      picture: (name) => pictureStore.get(name),
    },
    location,
    go: (path) => history.pushState(null, "", path),
    connect: (id, client, screenName) => new SseTransport(id, client, screenName, FORMAT_VERSION),
    askName,
    confirm: confirmFirst,
    say: (text) => (message = text),
    showLinks: (list) => (links = list),
    named: (next, saved) => {
      name = next;
      if (saved !== undefined) unsaved = saved;
    },
    changed: (next) => (room = next),
  });
  let room: RoomState = $state.raw(rooms.state);

  /** Whether the board has nothing to lose: no objects, malzeit's palette, and neither
   * description nor tags (board-files spec, "The palette in a file" and "Description and tags of an opened file"). */
  const isEmpty = (of: Engine) => of.getEntries().every((e) => e.type === "grid");

  /** The inspector's New button: a new board, or in a room a new room (board-files spec,
   * "Start a new board"; rooms spec, "Start a new room"). */
  async function startNew(): Promise<void> {
    if (!engine || engine.busy() || asking || exporting || confirming || naming) return;
    engine.finishWriting();
    if (room.id) return rooms.startNew();
    if (!isEmpty(engine) && !(await confirmFirst("Start a new board?", "Everything on the board that is not saved to a file is lost.", "New board"))) return;
    if (!engine || engine.busy() || room.id) return;
    engine.load(newBoard());
    engine.setView({ x: 0, y: 0, zoom: 1 });
    name = null;
    unsaved = false;
    rooms.keeper.changed();
    rooms.keeper.claim();
  }

  /** The name field at the top left: the board's name, or none when it is emptied (page-layout
   * spec, "Rename the board"). */
  function rename(text: string): void {
    const trimmed = text.trim();
    name = trimmed === "" ? null : trimmed;
    rooms.keeper.detailsChanged();
  }

  // Fires on reload and on closing the tab: the board is written at once, with a text or note
  // that is still open (board-storage spec, "Kept without delay"). In a room the others see
  // the user leave at once.
  function onPageHide(): void {
    engine?.finishWriting();
    rooms.pageHidden();
  }

  // A page restored from the browser's cache, or moved through its history, joins again.
  function onPageShow(e: PageTransitionEvent): void {
    if (e.persisted && roomIdFromPath(location.pathname)) location.reload();
  }

  function onPopState(): void {
    if (roomIdFromPath(location.pathname) !== room.id) location.reload();
  }

  function askToReplace(fileName: string, forEveryone = false): Promise<boolean> {
    return new Promise((resolve) => {
      asking = {
        fileName,
        forEveryone,
        answer: (replace) => {
          asking = null;
          resolve(replace);
        },
      };
    });
  }

  /** The dialog for the description and the tags, while it is open. */
  let describing: { saving: boolean; answer: (to: AboutEntry | null) => void } | null = $state(null);

  /** Asks for the description and the tags and puts them on the board; false after Cancel. With
   * `saving` for the file that is saved next (board-description spec). */
  function describe(saving: boolean): Promise<boolean> {
    return new Promise((resolve) => {
      describing = {
        saving,
        answer: (to) => {
          describing = null;
          if (to) engine?.setAbout(to);
          resolve(to !== null);
        },
      };
    });
  }

  function openDescription(): void {
    if (!engine || engine.busy() || describing) return;
    engine.finishWriting();
    void describe(false);
  }

  /** Downloads the board (board-files spec, "Save to a file"), which needs a description. */
  async function save(): Promise<void> {
    if (!engine || engine.busy() || describing) return;
    engine.finishWriting();
    if (!engineState.about.description && !(await describe(true))) return;
    const objects = engine.getEntries();
    // The file holds the pictures of its images: those not loaded yet are fetched first.
    const pictures = engine.pictures;
    const absent = new Set(objects.flatMap((o) => (o.type === "image" && !pictures.has(o.picture) ? [o.picture] : [])));
    if (absent.size) await Promise.all([...absent].map((n) => pictures.whenSettled(n)));
    name ??= defaultName(new Date());
    const { data, missing } = boardData(objects, (n) => pictures.get(n));
    download(name + EXTENSION, boardBlob(fileText(data)));
    if (missing) message = "Some pictures could not be loaded, so their images are not in the file.";
    unsaved = missing > 0;
    rooms.keeper.detailsChanged();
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
    if (!engine || engine.busy() || asking || exporting || describing) return;
    const result = parseBoard(await file.text());
    if ("error" in result) {
      message = REFUSED[result.error];
      return;
    }
    if (room.id) {
      // In a room the file replaces everyone's board, always after asking, as one change the
      // user can undo (board-files spec, "Open a file in a room").
      if (!(await askToReplace(file.name, true)) || engine.busy() || !room.id) return;
      for (const picture of result.pictures) engine.pictures.add(picture);
      engine.replaceBoard(result.objects);
      engine.showAll();
      name = boardName(file.name);
      // For the others in the room the board changed; for who opened the file it is the file's.
      unsaved = false;
      rooms.keeper.changed();
      return;
    }
    // An empty board has nothing to lose. What is still being typed counts.
    engine.finishWriting();
    if (unsaved && !isEmpty(engine) && !(await askToReplace(file.name))) return;
    if (engine.busy()) return;
    for (const picture of result.pictures) engine.pictures.add(picture);
    engine.load(result.objects);
    engine.showAll();
    name = boardName(file.name);
    unsaved = false;
    rooms.keeper.changed();
  }

  /** Opens the export dialog, or says that there is nothing to export (board-export spec). */
  function openExport(): void {
    if (!engine || engine.busy() || asking || exporting) return;
    engine.finishWriting();
    if (engine.getObjectIds().length === 0) {
      message = "The board is empty, so there is nothing to export.";
      return;
    }
    exporting = true;
  }

  /** Opens the help, or puts a legend onto the board (shape-meanings spec). */
  function openMeanings(): void {
    if (!engine || engine.busy()) return;
    engine.finishWriting();
    explaining = true;
  }

  /** Whether the dialog with all keys is open. */
  let listing = $state(false);

  function openShortcuts(): void {
    if (!engine || engine.busy()) return;
    engine.finishWriting();
    listing = true;
  }

  function insertLegend(): void {
    if (!engine || engine.busy()) return;
    engine.finishWriting();
    if (!engine.insertLegend()) message = "Nothing on this board has a meaning yet, so there is nothing for a legend to explain.";
    else if (room.following) rooms.follow(null);
  }

  /** Makes a Mermaid flowchart of the objects `ids` (shapes-to-mermaid spec). */
  async function convertToMermaid(ids: string[]): Promise<void> {
    if (!engine || engine.busy()) return;
    const made = await engine.convertToMermaid(ids);
    if (!made) return;
    if (room.following) rooms.follow(null);
    if ("error" in made) message = made.error === "too long" ? "This is too much for one Mermaid diagram. Select a part of it." : `Mermaid cannot draw this selection: ${made.error}`;
    else message = leftOutText(made.leftOut);
  }

  /** Adds the flowchart of the diagram `id` as shapes, and says what they do not show as it did. */
  async function convertFlowchart(id: string): Promise<void> {
    const shown = engine && !engine.busy() ? engine.drawingOf(id) : null;
    if (!engine || !shown) return;
    message = null;
    const losses = await engine.convertFlowchart(id, drawnFlowchart(shown.drawing.svg));
    message = losses ? flowchartNotice(losses) : "This flowchart could not be converted. Try again when it is drawn without an error.";
    if (losses && room.following) rooms.follow(null);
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

  /** What a drop here will do, while files are dragged over the page. */
  let dropping: { hint: DropHint; x: number; y: number } | null = $state.raw(null);

  // A file dropped anywhere on the page opens, instead of the browser showing it.
  function onDragOver(e: DragEvent): void {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = looking ? "none" : "copy";
    if (looking || !engine || asking || exporting || describing) return;
    const types = [...e.dataTransfer!.items].filter((i) => i.kind === "file").map((i) => i.type);
    dropping = { hint: dropHint(types, room.id ? "room" : isEmpty(engine) ? "empty" : "own"), x: e.clientX, y: e.clientY };
  }

  /** The files left the window, or the drag was given up; between two parts of the page there is a next one. */
  function onDragLeave(e: DragEvent): void {
    if (!e.relatedTarget) dropping = null;
  }

  // Picture files become images where they are dropped; any other file is opened as a board
  // (board-files spec, "Open a file"; images spec, "Drop a picture").
  function onDrop(e: DragEvent): void {
    dropping = null;
    if (!carriesFiles(e)) return;
    e.preventDefault();
    if (looking) return;
    const files = [...e.dataTransfer!.files];
    const pictures = files.filter((f) => PICTURE_FILE_TYPES.includes(f.type));
    if (pictures.length) {
      void engine?.addPictures(pictures, { clientX: e.clientX, clientY: e.clientY });
      return;
    }
    if (files[0]) void open(files[0]);
  }

  /** The objects whose parts of the copied style are being chosen, or null. */
  let choosingFor: string[] | null = $state.raw(null);

  /** Copies the style of `ids` or pastes the copied one onto them, and says so when nothing comes of
   * it (copy-style spec). */
  function onStyle(what: StyleAction, ids: string[]): void {
    if (!engine || !ids.length || engine.busy()) return;
    choosingFor = null;
    if (what === "copy") {
      if (!engine.copyStyle(ids)) message = "What is selected has no style to copy.";
      return;
    }
    const found = engine.styleChanges(ids);
    if (!found) message = `No style is copied yet. Select an object and press ${KEYS.copyStyle} first.`;
    else if (engine.describe(ids).selection.locked) message = "Locked objects keep their style.";
    else if (!found.fits) message = "Nothing of the copied style fits what is selected.";
    else if (what === "paste") engine.pasteStyle(ids);
    else if (!found.changes.length) message = "What is selected looks like the copied style already.";
    else choosingFor = ids;
  }

  // In the capture phase, so the keys work while a field has the focus, before the browser
  // saves or opens a page of its own.
  function onKeyDown(e: KeyboardEvent): void {
    const style = styleKey(e);
    if (style) {
      // A field keeps the browser's own keys, such as Ctrl+Shift+V for pasting without the format.
      if (notForBoard(e.target) || mindmap) return;
      e.preventDefault();
      if (engine) onStyle(style, engine.getSelection());
      return;
    }
    const id = keyOf(e, "board");
    if (id === "find") {
      // In a dialog the browser's own search finds what is in it.
      if (document.querySelector("dialog:modal")) return;
      e.preventDefault();
      if (!e.repeat) openSearch();
      return;
    }
    if (id !== "open" && id !== "save" && id !== "export") return;
    e.preventDefault();
    // Opening a file changes the board.
    if (looking && id === "open") return;
    // A dialog waits for its answer first.
    if (asking || exporting || describing || listing || naming || links || room.phase === "gone" || room.phase === "outdated" || confirming) return;
    if (id === "export") openExport();
    else if (id === "save") void save();
    else chooseFile();
  }
  const tuning = params.has("tune");

  onMount(() => {
    const created = createEngine(board!, loadPenSettings());
    created.setRecognition({ on: recognizing, settings: loadTuning() });
    created.setSnapToObjects(engineState.snapToObjects);
    created.setKeepFirst(engineState.keepFirst);
    created.setKeepTool(engineState.keepTool);
    created.setPictureSettings(loadPictureSettings());
    // A picture goes to the browser's storage as soon as it is here, before its image is on
    // the board; a picture not here is looked for there.
    created.pictures.onAdded((picture) => void pictureStore.put(picture));
    created.pictures.setSource((name) => pictureStore.get(name));
    engine = created;
    if (room.phase === "joining") {
      // A room link: the room's board comes from the server once the user has a name.
      void rooms.join();
    } else {
      const kept = restoreBoard();
      if (kept) {
        created.load(kept.objects);
        created.setView(kept.view);
        name = kept.name;
        unsaved = kept.unsaved;
        rooms.keeper.claim();
      } else {
        // The first board in this browser (layout spec, "The grid").
        created.load(newBoard());
      }
    }
    // Pictures no kept board shows any more go (board-storage spec, "Pictures come back").
    void pictureStore.keepOnly(keptPictures());
    const stopView = created.onViewChange((view) => {
      zoom = view.zoom;
      rooms.keeper.viewChanged();
    });
    onPaletteChange((to) => created.setPalette(to));
    const stopState = created.onStateChange((next) => {
      // The bar and the inspector both switch it in the engine.
      if (next.keepFirst !== engineState.keepFirst) saveKeepFirst(next.keepFirst);
      // The toolbar and a key.
      if (next.keepTool !== engineState.keepTool) saveKeepTool(next.keepTool);
      engineState = next;
      showPalette(next.palette);
    });
    const stopSearch = created.search.onChange((next) => (search = next));
    const stopEditor = created.onOpenDiagramEditor(openDiagram);
    const stopTargets = created.onTargetHover((hover) => {
      if (!hover) return tipAt(null);
      const { target } = hover;
      if (target.kind === "corner") {
        const detail = [`Makes it ${target.smooth ? "sharp" : "smooth"}`, ...(target.removable ? ["A double-click removes it"] : [])].join(". ");
        return tipAt(hover.rect, { label: target.smooth ? "Smooth corner" : "Sharp corner", key: keyLabel("Alt+click"), detail });
      }
      const key = keyLabel("Ctrl+click");
      if (target.kind === "link" && target.to === null) return tipAt(hover.rect, { label: "Dead link", detail: "The object is not on this board" });
      tipAt(hover.rect, target.kind === "link" ? { label: target.to === undefined ? "Open link" : "Go to", key, detail: target.to ?? target.href } : { label: target.checked ? "Untick" : "Tick", key });
    });
    const stopHints = created.onKeyHints((next) => (hints = next));
    const stopConflicts = created.onTextConflict((next) => (conflict = next));
    const stopMessages = created.onMessage((text) => (message = text));
    const stopBoard = created.onBoardChange(() => {
      unsaved = true;
      rooms.keeper.changed();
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
          drawn: () => created.drawnObjects(created.getObjectIds()),
          grid: () => engineState.grid,
          about: () => engineState.about,
          selection: () => created.getSelection(),
          view: () => ({ ...view }),
          boardChanges: () => boardChanges,
          late: () => created.waitingForDrag(),
          diagramState: (id: string) => created.diagramState(id),
          diagramSettled: (id: string) => created.diagramSettled(id),
          drawing: (id: string) => created.drawingOf(id)?.drawing.svg ?? null,
          noteLayout: (id: string) => created.formattedText(id)?.layout ?? null,
          formattedText: (id: string) => created.formattedText(id),
          connectorLabels: (id: string) => created.connectorLabels(id),
          textSize: (id: string) => created.textSize(id),
          room: () => rooms.people(),
          area: () => created.visibleArea(),
          overview: () => created.overviewState(),
          search: () => created.search.state() && { ...created.search.state(), words: created.search.words() },
          picture: (name: string) => {
            const p = created.pictures.get(name);
            return p ? { type: p.type, width: p.width, height: p.height, bytes: p.bytes.length } : null;
          },
        },
      });
    }
    return () => {
      rooms.stop();
      stopView();
      stopState();
      stopBoard();
      stopSearch();
      stopEditor();
      stopTargets();
      stopHints();
      tipAt(null);
      stopConflicts();
      stopMessages();
      created.destroy();
    };
  });
</script>

<svelte:window
  onkeydown={onPageKey}
  onkeydowncapture={(e) => {
    closeTypesOnKey(e);
    onKeyDown(e);
  }}
  onpointerdowncapture={(e) => {
    byTouch = e.pointerType === "touch";
    closeTypesOnPress(e);
  }}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
  onpagehide={onPageHide}
  onpageshow={onPageShow}
  onpopstate={onPopState}
/>
<!-- The board, with its menu, tool bar, zoom and quick bar, takes the window beside the inspector. -->
<div class="stage" style:right="{looking ? 0 : collapsed ? INSPECTOR_STRIP : INSPECTOR_WIDTH}px" bind:clientWidth={stageWidth} bind:clientHeight={stageHeight}>
  <div class="board" bind:this={board}></div>
  <!-- Before the controls, so that they lie over it, as does what the user drags onto the map. -->
  {#if engine && mapAt}<OverviewMap {engine} at={mapAt} />{/if}
  {#if shownHints.length && !looking}<KeyLine label="Keys" hints={shownHints} {area} />{/if}
  {#if engine}
    {#if mindmap && board}
      {const { id, start } = $derived(mindmap)}
      {#await loadMindmapEditor() then { default: MindmapEditor }}
        {#key id}
          <MindmapEditor
            bind:this={mindmapEditor}
            {engine}
            state={engineState}
            {id}
            {board}
            {area}
            {start}
            onclose={() => (mindmap = null)}
            onsource={() => {
              openEditor(id);
              mindmap = null;
            }}
            onsay={(text) => (message = text)}
          />
        {/key}
      {/await}
    {/if}
    <!-- Before the quick bar and the menu, whose popups may lie over them. -->
    {#if room.phase === "lost" && room.you}<LostMessage viewing={looking} {area} top={messageTop} />{/if}
    {#if message}<Notice {message} {area} ondismiss={() => (message = null)} />{/if}
    {#if search && searchAt}<SearchPanel bind:this={searchField} {engine} {search} at={searchAt} />{/if}
    {#if viewing}
      <ViewingPage name={name ?? placeholder} {zoom} onreset={() => engine?.resetZoom()} onstep={zoomStep} />
    {:else}
      <QuickBar {engine} state={engineState} width={stageWidth} height={stageHeight} editing={mindmap !== null} away={zen} oneditor={(id) => openEditor(id)} onconvert={convertFlowchart} ontomermaid={convertToMermaid} onmindmap={openMindmap} onexport={openExport} onstyle={onStyle} />
      <ZenButton on={zen} onswitch={switchZen} />
      <HierarchyPanel {engine} state={engineState} {area} docked={dockAt} away={zen || mindmap !== null} />
    {/if}
    {#if !looking}
      {#if choosingFor}<StyleParts {engine} state={engineState} ids={choosingFor} {area} onclose={() => (choosingFor = null)} />{/if}
      {#if engineState.connecting}<ConnectMenu {engine} end={engineState.connecting} {area} />{/if}
      <MainMenu
        {name}
        {placeholder}
        inRoom={room.id !== null}
        onopen={chooseFile}
        onsave={save}
        ondescription={openDescription}
        onexport={openExport}
        onfind={openSearch}
        onlegend={insertLegend}
        onmeanings={openMeanings}
        onshortcuts={openShortcuts}
        {keyHints}
        onkeyhints={(on) => {
          keyHints = on;
          saveKeyHints(on);
        }}
        onnew={() => void startNew()}
        onrename={rename}
        most={atTop.name}
        bind:width={nameWidth}
        bind:naming={namingBoard}
      />
      <Toolbar {engine} state={engineState} {types} ontypes={() => (types = !types)} onpick={() => {
        types = false;
        mindmap = null;
        // Also for the tool that is active already.
        if (source) engine?.endEdit();
      }} {recognizing} onrecognize={toggleRecognition} x={atTop.x} second={atTop.second} bind:width={toolsWidth} />
      <ToolRow {engine} state={engineState} {types} ontype={(source) => {
        types = false;
        void engine?.insertDiagram(source);
      }} {recognizing} onrecognize={toggleRecognition} middle={atTop.x + toolsWidth / 2} board={stageWidth} second={atTop.second} bind:width={rowWidth} bind:height={rowHeight} />
      <BottomBar
        {zoom}
        onreset={() => engine?.resetZoom()}
        onstep={zoomStep}
        onall={() => show("showAll")}
        onselection={() => show("showSelection")}
        selected={engineState.selection.count > 0}
        overview={!overview ? "off" : mapAt ? "on" : "no room"}
        onoverview={toggleOverview}
        tight={stageWidth < TIGHT}
        bind:width={bottomWidth}
        canUndo={engineState.canUndo}
        canRedo={engineState.canRedo}
        inRoom={room.id !== null}
        onundo={() => inHistory(() => engine?.undo())}
        onredo={() => inHistory(() => engine?.redo())}
        grid={engineState.grid}
        ongrid={(changes) => engine?.setGrid(changes)}
        snapToObjects={engineState.snapToObjects}
        onsnaptoobjects={(on) => {
          engine?.setSnapToObjects(on);
          saveSnapToObjects(on);
        }}
      />
    {/if}
  {/if}
</div>
{#if engine && !looking}
  <Inspector
    {engine}
    state={engineState}
    links={room.links}
    shortLink={room.shortLink}
    onnew={() => void startNew()}
    bind:collapsed
    bind:width={inspectorWidth}
    oneditor={(id) => openEditor(id)}
    onconvert={convertFlowchart}
    inRoom={room.id !== null && room.you !== null}
    people={room.people}
    you={room.you}
    following={room.following}
    onfollow={(client) => rooms.follow(client)}
    onshare={() => {
      if (!naming) void rooms.share();
    }}
    onlink={() => void rooms.showLinks()}
    onleave={() => rooms.leave()}
    onsay={(text) => (message = text)}
  />
{/if}
{#if engine && source && board}
  {#key source}
    <SourceEditor bind:this={sourceEditor} {engine} state={engineState} {board} {...source} onclose={editorClosed} />
  {/key}
{/if}
<input class="file" type="file" accept=".malzeit" tabindex="-1" aria-hidden="true" bind:this={fileInput} onchange={onFileChosen} />
{#if confirming}
  <ConfirmDialog title={confirming.title} text={confirming.text} confirm={confirming.confirm} onanswer={confirming.answer} />
{/if}
{#if conflict}
  <TextConflictDialog
    {conflict}
    onanswer={(keep) => {
      if (conflict) engine?.resolveText(conflict, keep);
      conflict = null;
      if (zenWaits) beginZen();
      if (searchWaits) beginSearch();
    }}
  />
{/if}
{#if asking}
  <ReplaceDialog fileName={asking.fileName} forEveryone={asking.forEveryone} onanswer={asking.answer} />
{/if}
{#if describing}
  <DescriptionDialog about={engineState.about} saving={describing.saving} onanswer={describing.answer} />
{/if}
{#if naming}
  <NameDialog purpose={naming.purpose} initial={loadName()} onanswer={naming.answer} />
{/if}
{#if links}
  <LinkDialog {links} shortLink={room.shortLink} onclose={() => (links = null)} />
{/if}
{#if room.phase === "outdated"}
  <OutdatedDialog onreload={() => location.reload()} />
{/if}
{#if room.phase === "gone"}
  <RoomGoneDialog hasCopy={room.hasCopy} onanswer={(answer) => void rooms.answerGone(answer)} />
{/if}
{#if explaining && engine}
  <MeaningsDialog
    {engine}
    onanswer={(answer) => {
      explaining = false;
      if (answer === "legend") insertLegend();
    }}
  />
{/if}
{#if listing}<ShortcutsDialog onclose={() => (listing = false)} />{/if}
{#if exporting}
  <ExportDialog selected={engineState.selection.count} bind:background canCopy={canCopyImage} onanswer={exportAs} />
{/if}
{#if dropping}<DropHintLabel {...dropping} />{/if}
{#if tuning && engine && !looking}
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
