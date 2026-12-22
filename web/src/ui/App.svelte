<script lang="ts">
  import { onMount } from "svelte";
  import {
    createEngine,
    FORMAT_VERSION,
    PICTURE_FILE_TYPES,
    DEFAULT_STYLE,
    boardData,
    isMindmap,
    newBoard,
    parseBoard,
    type Background,
    type BoardError,
    type Engine,
    type Area,
    type BoardEntry,
    type EngineState,
    type TextConflict,
  } from "../engine";
  import ExportDialog, { type ExportAction } from "./ExportDialog.svelte";
  import Inspector, { INSPECTOR_STRIP, INSPECTOR_WIDTH, loadCollapsed, saveCollapsed } from "./Inspector.svelte";
  import BottomBar from "./BottomBar.svelte";
  import QuickBar from "./QuickBar.svelte";
  import ConfirmDialog from "./ConfirmDialog.svelte";
  import SourceEditor from "./SourceEditor.svelte";
  import { boardBlob, boardName, defaultName, download, EXTENSION } from "./files";
  import Notice from "./Notice.svelte";
  import ReplaceDialog from "./ReplaceDialog.svelte";
  import TextConflictDialog from "./TextConflictDialog.svelte";
  import LinkDialog from "./LinkDialog.svelte";
  import NameDialog from "./NameDialog.svelte";
  import RoomGoneDialog from "./RoomGoneDialog.svelte";
  import OutdatedDialog from "./OutdatedDialog.svelte";
  import { createRoom, CreateError, loadName, NO_FREE_ROOM, roomIdFromPath, roomLinks, roomPath, roomShortLink, saveName } from "./room";
  import { BoardKeeper, keepRoom, keptPictures, restoreBoard, roomKey } from "./storage";
  import { PictureStore } from "./pictureStore";
  import { newClientId, RoomSession, type Person } from "../room/session";
  import { SseTransport, SendError, type TransportState } from "../room/transport";
  import { HttpRoomPictures, pictureBytes, ROOM_PICTURES } from "../room/pictures";
  import { loadPenSettings } from "./penSettings";
  import { loadPictureSettings } from "./pictureSettings";
  import { loadKeepFirst, loadSnapToObjects, saveKeepFirst, saveSnapToObjects } from "./snapping";
  import { loadRecognizing, loadTuning, saveRecognizing } from "./recognition";
  import Toolbar from "./Toolbar.svelte";
  import ToolRow from "./ToolRow.svelte";
  import TuningPanel from "./TuningPanel.svelte";
  import MainMenu from "./MainMenu.svelte";
  import { nextZoom } from "./zoomSteps";
  import { tipAt } from "./tooltip";
  import { keyLabel } from "./keys";

  let board: HTMLDivElement | undefined = $state();
  let engine: Engine | undefined = $state();
  // Live shape recognition, kept in the browser (shape-recognition spec).
  let recognizing = $state(loadRecognizing());

  function toggleRecognition(): void {
    recognizing = !recognizing;
    engine?.setRecognition({ on: recognizing });
    saveRecognizing(recognizing);
  }
  let zoom = $state(1);

  /** Zooms to the next step out or in, around the middle of the board, as the wheel does. */
  function zoomStep(direction: 1 | -1): void {
    if (!engine || !board) return;
    const view = engine.getView();
    const next = nextZoom(view.zoom, direction);
    const cx = board.clientWidth / 2;
    const cy = board.clientHeight / 2;
    engine.setView({ zoom: next, x: view.x + cx / view.zoom - cx / next, y: view.y + cy / view.zoom - cy / next });
    // A view the user chose ends following someone, as the wheel and Reset do.
    if (following) session?.follow(null);
  }
  let engineState: EngineState = $state({
    tool: "pen",
    ...DEFAULT_STYLE,
    snapToObjects: loadSnapToObjects(),
    keepFirst: loadKeepFirst(),
    grid: { on: false, step: 20 },
    canUndo: false,
    canRedo: false,
    selection: { count: 0, onlyNotes: false, onlyFrames: false, strokes: false, locked: false, groupable: false, grouped: false, alignable: 0 },
    diagram: null,
    image: null,
    frame: null,
    lastPicture: null,
    offeredArrow: null,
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
  /** The diagram whose source editor is open. */
  let editorFor: string | null = $state(null);
  /** Where that diagram was on screen when its editor opened, to open beside it. */
  let editorNear: Area | null = $state(null);

  function openEditor(id: string): void {
    editorNear = engine?.boxOf([id]) ?? null;
    editorFor = id;
  }

  /** The mind map edited on the board, and where the double-click was that opened it. */
  let mindmap: { id: string; start: { x: number; y: number } | null } | null = $state.raw(null);
  let mindmapEditor: { history(step: () => void): void } | undefined = $state();
  /** The editor comes with Mermaid's parser, so it is loaded once a mind map is selected. */
  const loadMindmapEditor = () => import("./MindmapEditor.svelte");
  $effect(() => {
    if (engineState.diagram && isMindmap(engineState.diagram.source)) void loadMindmapEditor();
  });

  /** Opens the mind map editor, or the source editor for a source that has an error. */
  function openMindmap(id: string, start: { x: number; y: number } | null = null): void {
    if (engineState.diagram?.id !== id) engine?.select([id]);
    if (engineState.diagram?.id !== id || engineState.diagram.error) openEditor(id);
    else mindmap = { id, start };
  }

  /** The editor of a diagram that was double-clicked or inserted. */
  function openDiagram(id: string, start: { x: number; y: number } | null): void {
    types = false;
    if (engineState.diagram?.id === id && isMindmap(engineState.diagram.source)) openMindmap(id, start);
    else openEditor(id);
  }

  /** Undo or redo from the page's buttons; the mind map editor finishes its own edits first. */
  function inHistory(step: () => void): void {
    if (mindmapEditor) mindmapEditor.history(step);
    else step();
  }

  /** Whether the row of diagram types is open below the toolbar (tool-selection spec). */
  let types = $state(false);
  const tool = $derived(engineState.tool);
  $effect(() => {
    // A tool picked by its key closes it too.
    void tool;
    types = false;
  });
  function closeTypesOnKey(e: KeyboardEvent): void {
    if (!types || e.key !== "Escape" || (e.target instanceof Element && e.target.closest("dialog"))) return;
    e.preventDefault();
    e.stopPropagation();
    types = false;
  }
  function closeTypesOnPress(e: PointerEvent): void {
    if (e.target instanceof Element && e.target.closest(".board, .mindmap")) types = false;
  }
  /** The size of the board's area, for the quick bar. */
  let stageWidth = $state(0);
  let stageHeight = $state(0);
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
  /** Keeps the user's own board; in a room, another keeper keeps the room's board. */
  const ownKeeper = new BoardKeeper(currentBoard, onRefused, undefined, keepPictures);
  let keeper = ownKeeper;

  // --- rooms (rooms, shared-board and presence specs) ------------------------------------

  /** The room the page is in, from its address /r/<uuid>, or null. */
  let roomId: string | null = $state(roomIdFromPath(location.pathname));
  let session: RoomSession | null = null;
  let people: Person[] = $state([]);
  let you: Person | null = $state(null);
  let following: string | null = $state(null);
  let roomState: TransportState | null = $state(null);
  /** The question for a screen name, while it is asked. */
  let naming: { purpose: "share" | "join"; answer: (name: string | null) => void } | null = $state(null);
  /** The links to send, while the link dialog is open. */
  let links: string[] | null = $state(null);
  /** The room's links, for the inspector while in a room. */
  let roomLinkList: string[] = $state([]);
  /** The room's short link, once the server gave one (rooms spec, "The short link to send"). */
  let shortLink: string | null = $state(null);
  /** Whether the room's server gives short links. */
  let shortLinks = false;
  /** The question before a new board or a new room, while it is asked. */
  /** A text the user finished that would replace someone else's: the question which to keep. */
  let conflict: TextConflict | null = $state(null);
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
  /** Shown when the room of the link is gone: whether a copy of its board is kept. */
  let gone: { id: string; hasCopy: boolean } | null = $state(null);
  /** Set when the room uses a newer malzeit than this page (rooms spec, "A room that uses a
   * newer malzeit"). */
  let outdated = $state(false);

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

  const ROOM_FULL = "This room has no space for more pictures.";
  /** Rooms spec, "A server without a free room". */
  const NO_ROOM = "The server has no free room: every room it can hold is in use. The board was not shared.";

  /** Where pictures this page lacks come from: the browser's storage, and in a room then the
   * room's server. */
  function pictureSource(room: HttpRoomPictures | null): void {
    engine?.pictures.setSource(room ? async (name) => (await pictureStore.get(name)) ?? room.get(name) : (name) => pictureStore.get(name));
  }

  /** Joins room `id` as `screenName`; `fit` shows all of its board once it arrives. */
  function enterRoom(id: string, screenName: string, fit: boolean, pictures = new HttpRoomPictures(id, engine!.pictures)): void {
    keeper.flush();
    pictureSource(pictures);
    keeper = new BoardKeeper(currentBoard, onRefused, roomKey(id), keepPictures);
    keepRoom(id);
    roomId = id;
    roomLinkList = [];
    shortLink = null;
    shortLinks = false;
    void roomLinks(id, location).then((list) => {
      if (roomId === id) roomLinkList = list;
    });
    const client = newClientId();
    session = new RoomSession(
      engine!,
      new SseTransport(id, client, screenName, FORMAT_VERSION),
      {
        people: (list, me) => {
          people = list;
          you = me;
        },
        state: (state) => {
          roomState = state;
          if (state === "gone") roomGone(id);
          else if (state === "outdated") roomOutdated();
        },
        welcomed: (first, short) => {
          if (first && fit) engine?.showAll();
          shortLinks = short;
          void askShortLink();
          keeper.changed();
        },
        following: (client) => (following = client),
        // Shared-board spec, "A change the room refuses".
        refused: (status) =>
          (message =
            status === 413 ? "The board in this room is full, so your last change was taken back." : "The server did not take your last change, so it was taken back."),
        refusedPicture: (status) =>
          (message = status === 413 ? `${ROOM_FULL} The image was taken back.` : "The server did not take the picture, so the image was taken back."),
      },
      client,
      pictures,
    );
  }

  function leaveRoomState(): void {
    pictureSource(null);
    roomLinkList = [];
    session = null;
    roomId = null;
    people = [];
    you = null;
    following = null;
    roomState = null;
  }

  /** Shows the user's own board, as it was before sharing or joining. */
  function showOwnBoard(): void {
    keeper.flush();
    keeper = ownKeeper;
    history.pushState(null, "", "/" + location.search);
    const kept = restoreBoard();
    engine!.load(kept?.objects ?? newBoard());
    engine!.setView(kept?.view ?? { x: 0, y: 0, zoom: 1 });
    name = kept?.name ?? null;
    unsaved = kept?.unsaved ?? false;
    ownKeeper.claim();
  }

  /** Turns the board into a room and shows the link to send (rooms spec, "Share the board"). */
  async function share(): Promise<void> {
    if (!engine || engine.busy() || roomId || naming) return;
    engine.finishWriting();
    const screenName = loadName() || (await askName("share"));
    if (!screenName) return;
    await startRoom(engine.getEntries(), screenName, false);
  }

  async function startRoom(objects: BoardEntry[], screenName: string, fit: boolean): Promise<void> {
    // The pictures go with the board: all of them must fit into the room (images spec, "A
    // room without space for a picture").
    const pictures = engine!.pictures;
    const names = [...new Set(objects.flatMap((o) => (o.type === "image" ? [o.picture] : [])))];
    await Promise.all(names.map((n) => pictures.whenSettled(n)));
    if (pictureBytes(pictures.pick(names)) > ROOM_PICTURES) {
      message = `${ROOM_FULL} The board was not shared.`;
      return;
    }
    let id: string;
    let room: HttpRoomPictures;
    try {
      id = await createRoom(objects);
      room = new HttpRoomPictures(id, pictures);
      // Before the link is shown, so that whoever opens it finds the pictures there.
      await Promise.all(pictures.pick(names).map((p) => room.upload(p.name)));
    } catch (error) {
      if (error instanceof CreateError && error.status === NO_FREE_ROOM) message = NO_ROOM;
      // Rooms spec, "A board too large to share".
      else if (error instanceof CreateError && error.status === 413) message = "The board is too large to share.";
      else message = error instanceof SendError && error.status === 413 ? `${ROOM_FULL} The board was not shared.` : "The server could not start a room.";
      return;
    }
    ownKeeper.flush();
    history.pushState(null, "", roomPath(id) + location.search);
    enterRoom(id, screenName, fit, room);
    links = await roomLinks(id, location);
  }

  /** Asks for the room's short link when the server gives them and the page has none yet. */
  async function askShortLink(): Promise<void> {
    const id = roomId;
    if (!id || !shortLinks || shortLink) return;
    const link = await roomShortLink(id, location);
    if (roomId === id && link) shortLink = link;
  }

  async function showLinks(): Promise<void> {
    void askShortLink();
    if (roomId) links = await roomLinks(roomId, location);
  }

  /** Leaves the room and goes back to the own board (rooms spec, "Leave a room"). */
  function leave(): void {
    if (!engine || !session) return;
    session.leave();
    leaveRoomState();
    showOwnBoard();
  }

  /** The inspector's New button: a new board, or in a room a new room (board-files spec,
   * "Start a new board"; rooms spec, "Start a new room"). */
  async function startNew(): Promise<void> {
    if (!engine || engine.busy() || asking || exporting || confirming || naming) return;
    engine.finishWriting();
    if (roomId) return newRoom();
    const empty = engine.getObjectIds().length === 0;
    if (!empty && !(await confirmFirst("Start a new board?", "Everything on the board that is not saved to a file is lost.", "New board"))) return;
    if (!engine || engine.busy() || roomId) return;
    engine.load(newBoard());
    engine.setView({ x: 0, y: 0, zoom: 1 });
    name = null;
    unsaved = false;
    keeper.changed();
    keeper.claim();
  }

  async function newRoom(): Promise<void> {
    const text = "You leave this room. Its board stays for the others, and this browser keeps a copy.";
    if (!(await confirmFirst("Start a new room?", text, "New room")) || !engine || !session) return;
    const screenName = you?.name ?? loadName();
    session.leave();
    leaveRoomState();
    name = null;
    await startRoom(newBoard(), screenName, false);
    // Without a new room, the own board, as after leaving.
    if (!roomId) showOwnBoard();
  }

  /** The name field at the top left: the board's name, or none when it is emptied (inspector
   * spec, "Rename the board in the inspector"). */
  function rename(text: string): void {
    const trimmed = text.trim();
    name = trimmed === "" ? null : trimmed;
    keeper.changed();
  }

  function roomGone(id: string): void {
    keeper.flush();
    pictureSource(null);
    session = null;
    people = [];
    you = null;
    following = null;
    gone = { id, hasCopy: restoreBoard(roomKey(id)) !== null };
  }

  /** The room took this page out, or did not take it: the room's copy stays as it is, and
   * the dialog asks for a reload, which brings the newer malzeit from the server. */
  function roomOutdated(): void {
    engine?.finishWriting();
    keeper.flush();
    session = null;
    people = [];
    you = null;
    following = null;
    outdated = true;
  }

  async function answerGone(answer: "share" | "own"): Promise<void> {
    const old = gone;
    gone = null;
    leaveRoomState();
    if (answer === "share" && old) {
      const copy = restoreBoard(roomKey(old.id));
      const screenName = loadName() || (await askName("share"));
      if (copy && screenName) {
        await startRoom(copy.objects, screenName, true);
        if (roomId) {
          try {
            localStorage.removeItem(roomKey(old.id));
          } catch {
            // It goes with the oldest rooms.
          }
          return;
        }
      }
    }
    showOwnBoard();
  }

  // Fires on reload and on closing the tab: the board is written at once, with a text or note
  // that is still open (board-storage spec, "Kept without delay"). In a room the others see
  // the user leave at once.
  function onPageHide(): void {
    engine?.finishWriting();
    keeper.flush();
    session?.leave();
    session = null;
  }

  // A page restored from the browser's cache, or moved through its history, joins again.
  function onPageShow(e: PageTransitionEvent): void {
    if (e.persisted && roomIdFromPath(location.pathname)) location.reload();
  }

  function onPopState(): void {
    if (roomIdFromPath(location.pathname) !== roomId) location.reload();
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

  /** Downloads the board (board-files spec, "Save to a file"). */
  async function save(): Promise<void> {
    if (!engine || engine.busy()) return;
    engine.finishWriting();
    const objects = engine.getEntries();
    // The file holds the pictures of its images: those not loaded yet are fetched first.
    const pictures = engine.pictures;
    const absent = new Set(objects.flatMap((o) => (o.type === "image" && !pictures.has(o.picture) ? [o.picture] : [])));
    if (absent.size) await Promise.all([...absent].map((n) => pictures.whenSettled(n)));
    name ??= defaultName(new Date());
    const { data, missing } = boardData(objects, (n) => pictures.get(n));
    download(name + EXTENSION, boardBlob(JSON.stringify(data)));
    if (missing) message = "Some pictures could not be loaded, so their images are not in the file.";
    unsaved = missing > 0;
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
    if (roomId) {
      // In a room the file replaces everyone's board, always after asking, as one change the
      // user can undo (board-files spec, "Open a file in a room").
      if (!(await askToReplace(file.name, true)) || engine.busy() || !roomId) return;
      for (const picture of result.pictures) engine.pictures.add(picture);
      engine.replaceBoard(result.objects);
      engine.showAll();
      name = boardName(file.name);
      keeper.changed();
      return;
    }
    // An empty board has nothing to lose.
    if (unsaved && engine.getObjectIds().length > 0 && !(await askToReplace(file.name))) return;
    if (engine.busy()) return;
    for (const picture of result.pictures) engine.pictures.add(picture);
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
    if (engine.getObjectIds().length === 0) {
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

  // Picture files become images where they are dropped; any other file is opened as a board
  // (board-files spec, "Open a file"; images spec, "Drop a picture").
  function onDrop(e: DragEvent): void {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    const files = [...e.dataTransfer!.files];
    const pictures = files.filter((f) => PICTURE_FILE_TYPES.includes(f.type));
    if (pictures.length) {
      void engine?.addPictures(pictures, { clientX: e.clientX, clientY: e.clientY });
      return;
    }
    if (files[0]) void open(files[0]);
  }

  // In the capture phase, so the keys work while a field has the focus, before the browser
  // saves or opens a page of its own.
  function onKeyDown(e: KeyboardEvent): void {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (e.shiftKey ? key !== "e" : key !== "s" && key !== "o") return;
    e.preventDefault();
    // A dialog waits for its answer first.
    if (asking || exporting || editorFor || naming || links || gone || outdated || confirming) return;
    if (key === "e") openExport();
    else if (key === "s") void save();
    else chooseFile();
  }
  const tuning = params.has("tune");

  onMount(() => {
    const created = createEngine(board!, loadPenSettings());
    created.setRecognition({ on: recognizing, settings: loadTuning() });
    created.setSnapToObjects(engineState.snapToObjects);
    created.setKeepFirst(engineState.keepFirst);
    created.setPictureSettings(loadPictureSettings());
    // A picture goes to the browser's storage as soon as it is here, before its image is on
    // the board; a picture not here is looked for there.
    created.pictures.onAdded((picture) => void pictureStore.put(picture));
    created.pictures.setSource((name) => pictureStore.get(name));
    engine = created;
    const joining = roomId;
    if (joining) {
      // A room link: the room's board comes from the server once the user has a name.
      void askName("join").then((screenName) => {
        if (screenName && roomId === joining) enterRoom(joining, screenName, true);
        else if (roomId === joining) {
          leaveRoomState();
          showOwnBoard();
        }
      });
    } else {
      const kept = restoreBoard();
      if (kept) {
        created.load(kept.objects);
        created.setView(kept.view);
        name = kept.name;
        unsaved = kept.unsaved;
        keeper.claim();
      } else {
        // The first board in this browser (layout spec, "The grid").
        created.load(newBoard());
      }
    }
    // Pictures no kept board shows any more go (board-storage spec, "Pictures come back").
    void pictureStore.keepOnly(keptPictures());
    const stopView = created.onViewChange((view) => {
      zoom = view.zoom;
      keeper.viewChanged();
    });
    const stopState = created.onStateChange((next) => {
      // The bar and the inspector both switch it in the engine.
      if (next.keepFirst !== engineState.keepFirst) saveKeepFirst(next.keepFirst);
      engineState = next;
    });
    const stopEditor = created.onOpenDiagramEditor(openDiagram);
    const stopTargets = created.onTargetHover((hover) => {
      if (!hover) return tipAt(null);
      const key = keyLabel("Ctrl+click");
      const { target } = hover;
      tipAt(hover.rect, target.kind === "link" ? { label: "Open link", key, detail: target.href } : { label: target.checked ? "Untick" : "Tick", key });
    });
    const stopConflicts = created.onTextConflict((next) => (conflict = next));
    const stopMessages = created.onMessage((text) => (message = text));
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
          grid: () => engineState.grid,
          selection: () => created.getSelection(),
          view: () => ({ ...view }),
          boardChanges: () => boardChanges,
          diagramState: (id: string) => created.diagramState(id),
          noteLayout: (id: string) => created.formattedText(id)?.layout ?? null,
          formattedText: (id: string) => created.formattedText(id),
          connectorLabels: (id: string) => created.connectorLabels(id),
          room: () => session?.people() ?? null,
          area: () => created.visibleArea(),
          picture: (name: string) => {
            const p = created.pictures.get(name);
            return p ? { type: p.type, width: p.width, height: p.height, bytes: p.bytes.length } : null;
          },
        },
      });
    }
    return () => {
      session?.stop();
      stopView();
      stopState();
      stopBoard();
      stopEditor();
      stopTargets();
      tipAt(null);
      stopConflicts();
      stopMessages();
      created.destroy();
    };
  });
</script>

<svelte:window
  onkeydowncapture={(e) => {
    closeTypesOnKey(e);
    onKeyDown(e);
  }}
  onpointerdowncapture={closeTypesOnPress}
  ondragover={onDragOver}
  ondrop={onDrop}
  onpagehide={onPageHide}
  onpageshow={onPageShow}
  onpopstate={onPopState}
/>
<!-- The board, with its menu, tool bar, zoom and quick bar, takes the window beside the inspector. -->
<div class="stage" style:right="{collapsed ? INSPECTOR_STRIP : INSPECTOR_WIDTH}px" bind:clientWidth={stageWidth} bind:clientHeight={stageHeight}>
  <div class="board" bind:this={board}></div>
  {#if engine}
    {#if mindmap && board}
      {@const { id, start } = mindmap}
      {#await loadMindmapEditor() then { default: MindmapEditor }}
        {#key id}
          <MindmapEditor
            bind:this={mindmapEditor}
            {engine}
            state={engineState}
            {id}
            {board}
            area={{ w: stageWidth, h: stageHeight }}
            {start}
            onclose={() => (mindmap = null)}
            onsource={() => {
              openEditor(id);
              mindmap = null;
            }}
          />
        {/key}
      {/await}
    {/if}
    <QuickBar {engine} state={engineState} width={stageWidth} height={stageHeight} editing={mindmap !== null} oneditor={openEditor} onmindmap={openMindmap} onexport={openExport} />
    <MainMenu
      {name}
      {placeholder}
      inRoom={roomId !== null}
      onopen={chooseFile}
      onsave={save}
      onexport={openExport}
      onnew={() => void startNew()}
      onrename={rename}
    />
    <Toolbar {engine} state={engineState} {types} ontypes={() => (types = !types)} onpick={() => {
      types = false;
      mindmap = null;
    }} {recognizing} onrecognize={toggleRecognition} />
    <ToolRow {engine} state={engineState} {types} ontype={(source) => {
      types = false;
      void engine?.insertDiagram(source);
    }} {recognizing} onrecognize={toggleRecognition} />
    <BottomBar
      {zoom}
      onreset={() => engine?.resetZoom()}
      onstep={zoomStep}
      canUndo={engineState.canUndo}
      canRedo={engineState.canRedo}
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
  {#if roomId && you && roomState === "lost"}
    <span class="lost" role="status">Connection lost. Keep drawing: your changes are sent when it is back.</span>
  {/if}
</div>
{#if engine}
  <Inspector
    {engine}
    state={engineState}
    links={roomLinkList}
    {shortLink}
    onnew={() => void startNew()}
    bind:collapsed
    oneditor={openEditor}
    inRoom={roomId !== null && you !== null}
    {people}
    {you}
    {following}
    onfollow={(client) => session?.follow(client)}
    onshare={share}
    onlink={showLinks}
    onleave={leave}
  />
{/if}
{#if engine && editorFor}
  <SourceEditor
    {engine}
    id={editorFor}
    near={editorNear}
    error={engineState.diagram?.id === editorFor ? engineState.diagram.error : null}
    onclose={() => (editorFor = null)}
  />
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
    }}
  />
{/if}
{#if asking}
  <ReplaceDialog fileName={asking.fileName} forEveryone={asking.forEveryone} onanswer={asking.answer} />
{/if}
{#if naming}
  <NameDialog purpose={naming.purpose} initial={loadName()} onanswer={naming.answer} />
{/if}
{#if links}
  <LinkDialog {links} {shortLink} onclose={() => (links = null)} />
{/if}
{#if outdated}
  <OutdatedDialog onreload={() => location.reload()} />
{/if}
{#if gone}
  <RoomGoneDialog hasCopy={gone.hasCopy} onanswer={answerGone} />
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

  .lost {
    position: absolute;
    top: 60px;
    left: 50%;
    transform: translateX(-50%);
    padding: 6px 12px;
    border-radius: var(--ui-panel-radius);
    background: var(--ui-warning);
    box-shadow: var(--ui-shadow);
    font: var(--ui-font);
    white-space: nowrap;
  }
</style>
