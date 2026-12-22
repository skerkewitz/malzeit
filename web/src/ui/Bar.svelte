<script lang="ts">
  // One quick bar: for the selection (live), or pinned for the objects it was opened for. It
  // holds colours, widths (note colours for notes), the one thing the objects have to offer (an
  // image's details, a diagram's source) and Delete; for a mixed set only what all share.
  //
  // The live bar sits above the selection, below it when there is no room, and steps aside
  // while the user drags, draws, pans or writes. Moved by its grip, it stays where it was
  // dropped until the selection changes (QuickBar resets `at`). Pinned, it stays at `at` and
  // keeps acting on its own objects. Its Details popover opens beside the objects, never over
  // them, and can be moved and pinned too; a pinned popover is QuickBar's.
  import { untrack } from "svelte";
  import { isMindmap, type Area, type ArrangeCommand, type BoardObject, type ConnectorStyle, type Engine, type EngineState, type RadiusChange, type ShapeEntry } from "../engine";
  import { ALIGN_ITEMS, KEEP_FIRST } from "./align";
  import { ARROW_RULE, ARROW_WORDS } from "./arrowWords";
  import ChoiceMenu, { type Choice } from "./ChoiceMenu.svelte";
  import Icon from "./Icon.svelte";
  import DetailsPopover, { subjectOf } from "./DetailsPopover.svelte";
  import { KEYS, keyLabel } from "./keys";
  import LinkLine from "./LinkLine.svelte";
  import MoreMenu, { type MoreItem } from "./MoreMenu.svelte";
  import StyleControls from "./StyleControls.svelte";
  import { objectsStyle } from "./styleChoice";
  import { tooltip } from "./tooltip";
  import { BANDS, barPlace, followDrawn, grab, keepInside, onScreen, popoverPlace, sameRect, type Point, type Rect, type Size } from "./placement";

  let {
    engine,
    state: es,
    ids,
    live,
    pinned,
    at,
    area,
    hidden = false,
    pinnedPopovers,
    onmove,
    onpin,
    onpinpopover,
    onshowpinned,
    oneditor,
    onmindmap,
    onexport,
  }: {
    engine: Engine;
    state: EngineState;
    /** The objects the bar acts on: the selection, or those it was pinned for. */
    ids: string[];
    /** Whether this is the selection's bar. */
    live: boolean;
    pinned: boolean;
    /** Where the bar was dropped or pinned; null while it follows its objects. */
    at: Point | null;
    area: Size;
    /** Whether to leave the bar out, as for a selection that has a pinned bar already. */
    hidden?: boolean;
    /** The images and frames that have a pinned Details or Grids popover. */
    pinnedPopovers: Set<string>;
    onmove: (at: Point) => void;
    /** Pins the bar at `at`, or unpins it with null. */
    onpin: (at: Point | null) => void;
    /** Pins the popover of image or frame `id` at `at`. */
    onpinpopover: (id: string, at: Point) => void;
    /** Brings the pinned popover of image or frame `id` to the front. */
    onshowpinned: (id: string) => void;
    oneditor: (id: string) => void;
    /** Opens the mind map editor of the diagram `id`. */
    onmindmap: (id: string) => void;
    /** Opens the export dialog for the selection, as Ctrl+Shift+E does. */
    onexport: () => void;
  } = $props();

  const POPOVER_WIDTH = 260;

  // --- following the objects ----------------------------------------------------------------

  let box: Area | null = $state(null);
  let busy = $state(false);
  /** Whether the bar's own objects are being dragged, which hides even a pinned bar. */
  let dragged = $state(false);

  $effect(() => {
    const wanted = ids;
    return untrack(() =>
      followDrawn(engine, () => {
        const next = wanted.length ? engine.boxOf(wanted) : null;
        if (!sameRect(next, box)) box = next;
        const now = engine.busy() || engine.writing();
        if (now !== busy) busy = now;
        const selected = engine.busy() ? engine.getSelection() : [];
        const mine = selected.length > 0 && wanted.some((id) => selected.includes(id));
        if (mine !== dragged) dragged = mine;
      }),
    );
  });

  // --- what the objects are -------------------------------------------------------------------

  let objects: BoardObject[] = $derived.by(() => {
    void es;
    const wanted = new Set(ids);
    return engine.getObjects().filter((o) => wanted.has(o.id));
  });
  let info = $derived.by(() => {
    void es;
    return engine.describe(ids);
  });
  let style = $derived(objectsStyle(objects));

  // The live bar acts as the inspector does, so that new objects take the style too; a pinned
  // bar changes only its own objects.
  function setColor(value: string): void {
    if (live) engine.setColor(value);
    else engine.restyleObjects(ids, { color: value });
  }

  function setWidth(value: number): void {
    if (live) engine.setWidth(value);
    else engine.restyleObjects(ids, { width: value });
  }

  function setTextSize(value: number): void {
    if (live) engine.setTextSize(value);
    else engine.restyleObjects(ids, { textSize: value });
  }

  function setKind(value: ShapeEntry): void {
    if (live) engine.setShapeKind(value);
    else engine.restyleObjects(ids, { shapeKind: value });
  }

  function setRadius(value: RadiusChange): void {
    if (live) engine.setRadius(value);
    else engine.restyleObjects(ids, { radius: value });
  }

  function setFill(value: string | null): void {
    if (live) engine.setFill(value);
    else engine.restyleObjects(ids, { fill: value });
  }

  function setConnector(value: Partial<ConnectorStyle>): void {
    if (live) engine.setConnector(value);
    else engine.restyleObjects(ids, { connector: value });
  }

  // --- the words for connectors (quick-bar spec, "Connectors in the quick bar") ----------------

  /** Writing one's own word opens the text of a connector, so it is offered for one alone. */
  const OWN = "own word";
  let words: Choice[] = $derived([...ARROW_WORDS.map((word) => ({ value: word, name: word })), ...(ids.length === 1 ? [{ value: OWN, name: "Own…", key: "Enter" }] : [])]);
  /** The text on the line that all the connectors share. */
  let word = $derived.by(() => {
    const texts = new Set(objects.map((o) => (o.type === "connector" ? o.text : undefined)));
    return texts.size === 1 ? ([...texts][0] ?? null) : null;
  });

  function pickWord(value: string): void {
    if (value === OWN) engine.writeText(ids[0]);
    else engine.labelConnectors(ids, value);
  }

  // --- the More menu (quick-bar spec, "The More menu") ---------------------------------------
  // Clipboard actions first, then editing, then arranging, then export, and Delete last; actions
  // to come on a selection join the group they belong to (ui-philosophy). Locked objects have
  // only what does not change them, and Unlock.

  let locked = $derived(info.selection.locked);

  /** A command on the bar's objects. The selection's own bar works as the key does, so that the
   * selection follows. */
  const arrange = (command: ArrangeCommand) => () => (live ? engine.arrange(command) : engine.arrange(command, ids));

  let more: MoreItem[] = $derived.by(() => {
    const only = objects.length === 1 ? objects[0] : null;
    const writable = only && (only.type === "shape" || only.type === "note" || only.type === "text") ? only.id : null;
    const { frame } = info;
    const diagram = info.diagram;
    const copy: MoreItem = { label: "Copy", icon: "copy", keys: keyLabel("Ctrl+C"), group: 0, run: () => engine.copyObjects(ids, false) };
    const duplicate: MoreItem = { label: "Duplicate", icon: "duplicate", keys: keyLabel("Ctrl+D"), group: 0, run: () => engine.duplicate(ids) };
    const toFile: MoreItem = { label: "Export\u2026", icon: "export", keys: KEYS.export, group: 3, run: exportThese };
    if (locked) return [copy, duplicate, { label: "Unlock", icon: "unlock", keys: KEYS.lock, group: 2, run: arrange("unlock") }, toFile];
    const items: MoreItem[] = [copy, { label: "Cut", icon: "cut", keys: keyLabel("Ctrl+X"), group: 0, run: () => engine.copyObjects(ids, true) }, duplicate];
    if (writable) items.push({ label: "Edit text", icon: "edit", keys: "Enter", group: 1, run: () => engine.writeText(writable) });
    if (only?.type === "connector") {
      const { id } = only;
      items.push(
        { label: "Edit text", icon: "edit", keys: "Enter", group: 1, run: () => engine.writeText(id) },
        { label: "Edit text at start", icon: "edit", keys: "", group: 1, run: () => engine.writeText(id, "startText") },
        { label: "Edit text at end", icon: "edit", keys: "", group: 1, run: () => engine.writeText(id, "endText") },
      );
    }
    if (diagram && isMindmap(diagram.source)) items.push({ label: "Edit mind map", icon: "mermaid", keys: "", group: 1, run: () => onmindmap(diagram.id) });
    if (diagram) items.push({ label: "Edit source", icon: "code", keys: "", group: 1, run: () => oneditor(diagram.id) });
    if (frame) items.push({ label: "Rename", icon: "edit", keys: KEYS.rename, group: 1, run: () => engine.writeText(frame.id) });
    if (info.selection.groupable) items.push({ label: "Group", icon: "group", keys: KEYS.group, group: 2, run: arrange("group") });
    if (info.selection.grouped) items.push({ label: "Ungroup", icon: "ungroup", keys: KEYS.ungroup, group: 2, run: arrange("ungroup") });
    if (info.selection.onlyFrames) items.push({ label: objects.length > 1 ? "Remove frames" : "Remove frame", icon: "ungroup", keys: KEYS.ungroup, group: 2, run: arrange("ungroup") });
    items.push(
      { label: "Bring to front", icon: "front", keys: KEYS.front, group: 2, run: arrange("front") },
      { label: "Bring forward", icon: "forward", keys: KEYS.forward, group: 2, run: arrange("forward") },
      { label: "Send backward", icon: "backward", keys: KEYS.backward, group: 2, run: arrange("backward") },
      { label: "Send to back", icon: "back", keys: KEYS.back, group: 2, run: arrange("back") },
      { label: "Lock", icon: "lock", keys: KEYS.lock, group: 2, run: arrange("lock") },
      toFile,
      { label: "Delete", icon: "trash", keys: KEYS.delete, group: 4, run: () => engine.deleteObjects(ids) },
    );
    return items;
  });

  let aligning: MoreItem[] = $derived(
    ALIGN_ITEMS.filter((item) => info.selection.alignable >= item.needs).map((item) => ({
      label: item.label,
      icon: item.icon,
      keys: item.keys,
      group: item.needs,
      run: () => engine.align(item.command, ids),
    })),
  );

  /** The export dialog exports the selection, so a pinned bar selects its objects first. */
  function exportThese(): void {
    if (!live) engine.select(ids);
    onexport();
  }

  // --- place ----------------------------------------------------------------------------------

  let barW = $state(0);
  let barH = $state(0);
  let shown = $derived(!hidden && objects.length > 0 && (pinned ? !dragged : box !== null && onScreen(box, area) && !busy));
  let auto = $derived(box ? barPlace(box, { w: barW, h: barH }, area, BANDS) : null);
  let bar: Rect | null = $derived.by(() => {
    if (at) return { ...keepInside(at, { w: barW, h: barH }, area), w: barW, h: barH };
    return auto ? { x: auto.x, y: auto.y, w: barW, h: barH } : null;
  });

  // --- the Details or Grids popover, while not pinned ---------------------------------------

  let image = $derived(info.image);
  let subject = $derived(subjectOf(info));
  let subjectId = $derived(subject && (subject.kind === "image" ? subject.image.id : subject.frame.id));
  let details = $state(false);
  let popAt: Point | null = $state(null);
  let popH = $state(0);
  let popPinnedHere = $derived(subjectId !== null && pinnedPopovers.has(subjectId));
  let popShown = $derived(details && !locked && shown && subject !== null && !popPinnedHere);
  let pop: Rect | null = $derived.by(() => {
    const size = { w: POPOVER_WIDTH, h: popH };
    if (popAt) return { ...keepInside(popAt, size, area), ...size };
    if (!box) return null;
    // Below the objects, or below the bar when that is below them.
    const under = !at && auto?.below ? auto.y + barH : box.y + box.h;
    return { ...popoverPlace(box, size, area, BANDS, under), ...size };
  });

  function closeDetails(): void {
    details = false;
    popAt = null;
  }

  // Other objects (a new selection): the popover closes.
  let shownFor = "";
  $effect(() => {
    const key = ids.join(",");
    if (key === shownFor) return;
    shownFor = key;
    untrack(closeDetails);
  });

  function pinPopover(): void {
    if (!subjectId || !pop) return;
    onpinpopover(subjectId, { x: pop.x, y: pop.y });
    closeDetails();
  }

  function togglePin(): void {
    if (pinned) onpin(null);
    else if (bar) onpin({ x: bar.x, y: bar.y });
  }

  // Keeps the focus where it is, so a click on the bar does not end the text being written
  // through a lost focus.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

{#if shown && bar && (at || pinned)}
  <LinkLine from={bar} to={box} width={area.w} height={area.h} />
{/if}
{#if popShown && pop && popAt}
  <LinkLine from={pop} to={box} width={area.w} height={area.h} />
{/if}

{#if shown && bar}
  <div
    class="bar ui-panel"
    class:ui-pinned={pinned}
    role="toolbar"
    aria-label={pinned ? "Pinned quick bar" : "Quick bar"}
    style:left="{bar.x}px"
    style:top="{bar.y}px"
    bind:offsetWidth={barW}
    bind:offsetHeight={barH}
  >
    <!-- The grip moves the bar by pointer only; the keyboard needs no moving. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span class="ui-grip" use:tooltip={{ label: "Drag to move" }} onpointerdown={(e) => grab(e, bar, area, onmove)}><Icon name="grip" size={14} /></span>
    {#if locked}
      <button type="button" class="ui-text-btn" use:tooltip={{ label: "Unlock", key: KEYS.lock, detail: "Locked objects cannot be changed" }} onmousedown={keepFocus} onclick={arrange("unlock")}>
        <Icon name="unlock" size={14} />Unlock
      </button>
    {:else}
      <StyleControls choice={style} layout="bar" colorMenu oncolor={setColor} onwidth={setWidth} onpreview={(w) => engine.previewWidth(w, ids)} ontextsize={setTextSize} onkind={setKind} onfill={setFill} onradius={setRadius} onconnector={setConnector} />
      {#if style.onlyConnectors}
        <ChoiceMenu label="Word" tip={{ label: "Word on the line", detail: ARROW_RULE }} items={words} selected={word} onpick={pickWord} triggerClass="ui-text-btn">
          {#snippet trigger()}Word<Icon name="chevronDown" size={10} />{/snippet}
        </ChoiceMenu>
      {/if}
      {#if info.diagram}
        {@const diagram = info.diagram}
        {#if isMindmap(diagram.source)}
          <button type="button" class="ui-text-btn" use:tooltip={{ label: "Edit mind map", detail: "Adds, names and moves nodes on the board; a double-click does the same" }} onmousedown={keepFocus} onclick={() => onmindmap(diagram.id)}>
            <Icon name="mermaid" size={14} />Edit mind map
          </button>
        {/if}
        <button type="button" class="ui-text-btn" use:tooltip={{ label: "Edit source", detail: "Opens the Mermaid editor" }} onmousedown={keepFocus} onclick={() => oneditor(diagram.id)}>
          <Icon name="code" size={14} />Edit source
          {#if diagram.error}<span class="error-dot" role="status" aria-label="The source has an error"></span>{/if}
        </button>
      {:else if image}
        <button
          type="button"
          class="ui-text-btn"
          use:tooltip={{ label: "Details", detail: popPinnedHere ? "Pinned for this image" : "Name, description and size of the image" }}
          aria-expanded={details || popPinnedHere}
          onmousedown={keepFocus}
          onclick={() => (popPinnedHere ? onshowpinned(image.id) : details ? closeDetails() : (details = true))}
        >
          <Icon name="info" size={14} />Details
        </button>
        {#if image.cropping}
          <button type="button" class="ui-text-btn" use:tooltip={{ label: "Reset", detail: "Fits the whole picture into the box again" }} onmousedown={keepFocus} onclick={() => engine.resetCrop()}>
            <Icon name="undo" size={14} />Reset
          </button>
        {:else}
          <button
            type="button"
            class="ui-text-btn"
            use:tooltip={{ label: "Crop", detail: "Move and scale the picture inside the box; Enter or a click outside ends it" }}
            onmousedown={keepFocus}
            onclick={() => engine.cropImage(image.id)}
          >
            <Icon name="crop" size={14} />Crop
          </button>
        {/if}
      {:else if info.frame}
        {@const frame = info.frame}
        <button
          type="button"
          class="ui-text-btn"
          use:tooltip={{ label: "Grids", detail: popPinnedHere ? "Pinned for this frame" : "The layout grids inside this frame, for everyone" }}
          aria-expanded={details || popPinnedHere}
          onmousedown={keepFocus}
          onclick={() => (popPinnedHere ? onshowpinned(frame.id) : details ? closeDetails() : (details = true))}
        >
          <Icon name="grid" size={14} />Grids
        </button>
      {/if}
      {#if style.kind || info.diagram || image || info.frame}<span class="ui-divider"></span>{/if}
      {#if aligning.length}<MoreMenu items={aligning} option={{ label: KEEP_FIRST.label, on: es.keepFirst, set: (on) => engine.setKeepFirst(on) }} label="Align" icon="align" tip={{ label: "Align", detail: "Lines the objects up or spaces them evenly" }} />{/if}
      <button type="button" class="ui-icon-btn ui-small" use:tooltip={{ label: "Delete", key: KEYS.delete }} aria-label="Delete" onmousedown={keepFocus} onclick={() => engine.deleteObjects(ids)}>
        <Icon name="trash" size={15} />
      </button>
    {/if}
    <MoreMenu items={more} />
    <button
      type="button"
      class="ui-icon-btn ui-small ui-pin"
      use:tooltip={pinned ? { label: "Unpin and close" } : { label: "Pin here", detail: "Stays open for these objects" }}
      aria-label="Pin the quick bar"
      aria-pressed={pinned}
      onmousedown={keepFocus}
      onclick={togglePin}
    >
      <Icon name="pin" size={14} />
    </button>
  </div>
{/if}

{#if popShown && pop && subject}
  <DetailsPopover
    {engine}
    {subject}
    x={pop.x}
    y={pop.y}
    width={POPOVER_WIDTH}
    bind:height={popH}
    pinned={false}
    ongrab={(e) => grab(e, pop, area, (p) => (popAt = p))}
    onpin={pinPopover}
    onclose={closeDetails}
  />
{/if}

<style>
  .bar {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px 4px 3px 2px;
    white-space: nowrap;
  }

  .error-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ui-error);
  }
</style>
