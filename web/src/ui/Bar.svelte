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
  import { ARROW_RULE, ARROW_WORDS, canSwapHeads, hasStyle, isFlowchart, isMindmap, linkTo, type Area, type ArrangeCommand, type BoardObject, type Engine, type EngineState, notForBoard, type StyleChanges } from "../engine";
  import { ALIGN_ITEMS, KEEP_FIRST } from "./align";
  import Button from "./Button.svelte";
  import { copyPlain } from "./copy";
  import type { Choice } from "./choice";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import Icon from "./Icon.svelte";
  import DetailsPopover, { subjectOf } from "./DetailsPopover.svelte";
  import { KEYS } from "./keys";
  import LinkLine from "./LinkLine.svelte";
  import MoreMenu, { type MoreItem } from "./MoreMenu.svelte";
  import type { StyleAction } from "./copiedStyle";
  import ScalePopover from "./ScalePopover.svelte";
  import StyleControls from "./StyleControls.svelte";
  import { barStyle, barTargets } from "./styleChoice";
  import { bands, hierarchyPanel, overviewMap, searchPanel, takesPlace } from "./overBoard.svelte";
  import { coversPage } from "./Popup.svelte";
  import { tooltip } from "./tooltip.svelte";
  import { barPlace, DOTS_GAP, SHAPE_GAP, followDrawn, grab, keepInside, onScreen, popoverPlace, sameRect, type Point, type Rect, type Size } from "./placement";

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
    onconvert,
    onmindmap,
    onexport,
    onstyle,
    ontomermaid,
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
    /** Adds the flowchart of the diagram `id` as shapes beside it. */
    onconvert: (id: string) => void;
    /** Opens the mind map editor of the diagram `id`. */
    onmindmap: (id: string) => void;
    /** Opens the export dialog for the selection, as Ctrl+Shift+E does. */
    onexport: () => void;
    /** Copies the style of the objects `ids`, or pastes the copied one onto them, as the keys do for
     * the selection. */
    onstyle: (what: StyleAction, ids: string[]) => void;
    /** Makes a Mermaid flowchart of the objects `ids` beside them. */
    ontomermaid: (ids: string[]) => void;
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
    return engine.objectsOf(ids);
  });
  let info = $derived.by(() => {
    void es;
    return engine.describe(ids);
  });
  let style = $derived(barStyle(objects));
  /** What the style in the bar is for. */
  let styled = $derived(barTargets(objects).map((o) => o.id));

  /** The bar changes its own objects, a pinned one in place of the selected ones; new objects take over the style
   * from either. */
  const restyle = (changes: StyleChanges, of?: string[]) => engine.applyStyle(changes, of ?? styled);

  // --- the words for connectors (quick-bar spec, "Connectors in the quick bar") ----------------

  /** Writing one's own word opens the text of a connector, so it is offered for one alone. */
  const OWN = "own word";
  let words: Choice[] = $derived([...ARROW_WORDS.map(({ word }) => ({ value: word, name: word })), ...(ids.length === 1 ? [{ value: OWN, name: "Own…", key: KEYS.edit }] : [])]);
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
  // Clipboard actions first, then editing, then arranging, then Convert to Mermaid and Export…, and Delete last; actions
  // to come on a selection join the group they belong to (ui-philosophy). Locked objects have
  // only what does not change them, and Unlock.

  let locked = $derived(info.selection.locked);

  /** A command on the bar's objects. The selection's own bar works as the key does, so that the
   * selection follows. */
  const arrange = (command: ArrangeCommand) => () => (live ? engine.arrange(command) : engine.arrange(command, ids));

  /** What Delete, Lock and Unlock are called, which says when they reach more than what is selected
   * (quick-bar spec, "Actions that reach further"). */
  let deleting = $derived.by(() => {
    if (!info.selection.contents) return "Delete";
    if (!info.selection.onlyFrames) return "Delete with frame contents";
    return objects.length > 1 ? "Delete frames and contents" : "Delete frame and contents";
  });
  let locking = $derived(info.selection.partOfGroup ? "Lock group" : "Lock");
  let unlocking = $derived(info.selection.partOfGroup ? "Unlock group" : "Unlock");

  let more: MoreItem[] = $derived.by(() => {
    const only = objects.length === 1 ? objects[0] : null;
    const writable = only && (only.type === "shape" || only.type === "note" || only.type === "text") ? only.id : null;
    const { frame } = info;
    const diagram = info.diagram;
    const copy: MoreItem = { label: "Copy", icon: "copy", keys: KEYS.copy, group: 0, run: () => engine.copyObjects(ids, false) };
    const duplicate: MoreItem = { label: "Duplicate", icon: "duplicate", keys: KEYS.duplicate, group: 0, run: () => engine.duplicate(ids) };
    const toFile: MoreItem = { label: "Export\u2026", icon: "export", keys: KEYS.export, group: 3, run: exportThese };
    // Both leave the objects as they are, so locked ones have them too.
    const output: MoreItem[] = engine.hasFlowchart(ids) ? [{ label: "Convert to Mermaid", icon: "mermaid", keys: "", group: 3, run: () => ontomermaid(ids) }, toFile] : [toFile];
    const copyStyle: MoreItem[] = objects.some(hasStyle) ? [{ label: "Copy style", icon: "pipette", keys: KEYS.copyStyle, group: 0, run: () => onstyle("copy", ids) }] : [];
    const link = only && linkTo(only);
    const copyLink: MoreItem[] = link ? [{ label: "Copy link", icon: "link", keys: "", group: 0, run: () => copyPlain(link) }] : [];
    if (locked) return [copy, duplicate, ...copyStyle, ...copyLink, { label: unlocking, icon: "unlock", keys: KEYS.lock, group: 2, run: arrange("unlock") }, ...output];
    const items: MoreItem[] = [copy, { label: "Cut", icon: "cut", keys: KEYS.cut, group: 0, run: () => engine.copyObjects(ids, true) }, duplicate, ...copyStyle];
    if (copyStyle.length && es.styleCopied) {
      items.push(
        { label: "Paste style", icon: "brush", keys: KEYS.pasteStyle, group: 0, run: () => onstyle("paste", ids) },
        { label: "Paste parts of style\u2026", icon: "listChecks", keys: KEYS.chooseStyle, group: 0, run: () => onstyle("choose", ids) },
      );
    }
    items.push(...copyLink);
    if (writable) items.push({ label: "Edit text", icon: "edit", keys: KEYS.edit, group: 1, run: () => engine.writeText(writable) });
    if (only?.type === "connector") {
      const { id } = only;
      items.push(
        { label: "Edit text", icon: "edit", keys: KEYS.edit, group: 1, run: () => engine.writeText(id) },
        { label: "Edit text at start", icon: "edit", keys: "", group: 1, run: () => engine.writeText(id, "startText") },
        { label: "Edit text at end", icon: "edit", keys: "", group: 1, run: () => engine.writeText(id, "endText") },
      );
    }
    if (canSwapHeads(objects)) items.push({ label: "Swap heads", icon: "swap", keys: "", group: 1, run: () => engine.swapHeads(ids) });
    if (diagram && isMindmap(diagram.source)) items.push({ label: "Edit mind map", icon: "mermaid", keys: KEYS.edit, group: 1, run: () => onmindmap(diagram.id) });
    if (diagram) items.push({ label: "Edit source", icon: "code", keys: isMindmap(diagram.source) ? "" : KEYS.edit, group: 1, run: () => oneditor(diagram.id) });
    if (diagram && !diagram.error && isFlowchart(diagram.source)) items.push({ label: "Convert to shapes", icon: "shapes", keys: "", group: 1, run: () => onconvert(diagram.id) });
    if (frame && !frame.inner && !frame.hideTitle) items.push({ label: "Rename", icon: "edit", keys: KEYS.edit, group: 1, run: () => engine.writeText(frame.id) });
    if (engine.hasConnected(ids)) items.push({ label: "Select connected", icon: "connected", keys: "", group: 2, run: () => engine.selectConnected(live ? undefined : ids) });
    if (info.selection.groupable) items.push({ label: "Group", icon: "group", keys: KEYS.group, group: 2, run: arrange("group") });
    if (info.selection.grouped) items.push({ label: "Ungroup", icon: "ungroup", keys: KEYS.ungroup, group: 2, run: arrange("ungroup") });
    if (info.selection.onlyFrames) items.push({ label: objects.length > 1 ? "Remove frames" : "Remove frame", icon: "ungroup", keys: KEYS.ungroup, group: 2, run: arrange("ungroup") });
    if (info.selection.rotatable) {
      items.push(
        { label: "Rotate right", icon: "rotateRight", keys: KEYS.rotateRight, group: 2, run: () => engine.rotate("right", ids) },
        { label: "Rotate left", icon: "rotateLeft", keys: KEYS.rotateLeft, group: 2, run: () => engine.rotate("left", ids) },
      );
    }
    items.push(
      { label: "Scale\u2026", icon: "scale", keys: "", group: 2, run: openScale },
      { label: "Bring to front", icon: "front", keys: KEYS.front, group: 2, run: arrange("front") },
      { label: "Bring forward", icon: "forward", keys: KEYS.forward, group: 2, run: arrange("forward") },
      { label: "Send backward", icon: "backward", keys: KEYS.backward, group: 2, run: arrange("backward") },
      { label: "Send to back", icon: "back", keys: KEYS.back, group: 2, run: arrange("back") },
      { label: locking, icon: "lock", keys: KEYS.lock, group: 2, run: arrange("lock") },
      ...output,
      { label: deleting, icon: "trash", keys: KEYS.delete, group: 4, run: () => engine.deleteObjects(ids) },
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
  let shown = $derived(!hidden && objects.length > 0 && (pinned ? !dragged : box !== null && onScreen(box, area) && !busy && !es.connecting));
  let dotted = $derived(live && !locked && objects.length === 1 && (objects[0].type === "shape" || objects[0].type === "note"));
  /** The rotate handle is above the selection too. */
  let handled = $derived(live && info.selection.rotatable);
  let auto = $derived(box ? barPlace(box, { w: barW, h: barH }, area, bands, handled && dotted ? SHAPE_GAP : dotted || handled ? DOTS_GAP : undefined, overviewMap.at, searchPanel.at, hierarchyPanel.at) : null);
  let bar: Rect | null = $derived.by(() => {
    if (at) return { ...keepInside(at, { w: barW, h: barH }, area), w: barW, h: barH };
    return auto ? { x: auto.x, y: auto.y, w: barW, h: barH } : null;
  });
  takesPlace(() => (shown ? bar : null));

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
    return popAt ? { ...keepInside(popAt, size, area), ...size } : beside(size);
  });

  /** The place of a popover as large as `size` beside the objects. */
  function beside(size: Size): Rect | null {
    if (!box) return null;
    // Below the objects, or below the bar when that is below them.
    const under = !at && auto?.below ? auto.y + barH : box.y + box.h;
    return { ...popoverPlace(box, size, area, bands, under, overviewMap.at, searchPanel.at, hierarchyPanel.at), ...size };
  }

  // --- the Scale popover ----------------------------------------------------------------------

  let scaling = $state(false);
  let scaleSize: Size = $state({ w: 0, h: 0 });
  let scaleAt = $derived(scaling && !locked && shown ? beside(scaleSize) : null);

  function openScale(): void {
    closeDetails();
    scaling = true;
  }

  function closeDetails(): void {
    details = false;
    popAt = null;
  }

  /** Escape closes the popover before the board sees it, so the selection stays. In a field of it, Escape
   * leaves the field first. */
  function escape(e: KeyboardEvent): void {
    if (!popShown || e.key !== "Escape" || e.defaultPrevented || coversPage() || notForBoard(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    closeDetails();
  }

  // Other objects (a new selection): the popover closes.
  let shownFor = "";
  $effect(() => {
    const key = ids.join(",");
    if (key === shownFor) return;
    shownFor = key;
    untrack(closeDetails);
    scaling = false;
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
</script>

<svelte:window onkeydowncapture={escape} />

{#if shown && bar && (at || pinned)}
  <LinkLine from={bar} to={box} width={area.w} height={area.h} />
{/if}
{#if popShown && pop && popAt}
  <LinkLine from={pop} to={box} width={area.w} height={area.h} />
{/if}

{#if shown && bar}
  <div
    class={["bar ui-panel", { "ui-pinned": pinned }]}
    role="toolbar"
    aria-label={pinned ? "Pinned quick bar" : "Quick bar"}
    style:left="{bar.x}px"
    style:top="{bar.y}px"
    bind:offsetWidth={barW}
    bind:offsetHeight={barH}
  >
    <!-- The grip moves the bar by pointer only; the keyboard needs no moving. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span class="ui-grip" {@attach tooltip(() => ({ label: "Drag to move" }))} onpointerdown={(e) => grab(e, bar, area, onmove)}><Icon name="grip" size={14} /></span>
    {#if locked}
      <Button class="ui-text-btn" tip={{ label: unlocking, key: KEYS.lock, detail: "Locked objects cannot be changed" }} icon="unlock" iconSize={14} text={unlocking} onclick={arrange("unlock")} />
    {:else}
      <StyleControls choice={style} ids={styled} colorMenu onchange={restyle} onpreview={(changes, of) => engine.previewStyle(changes, of ?? styled)} />
      {#if style.onlyConnectors}
        <ChoiceMenu label="Word" tip={{ label: "Word on the line", detail: ARROW_RULE }} items={words} selected={word} onpick={pickWord} triggerClass="ui-text-btn">
          {#snippet trigger()}Word<Icon name="chevronDown" size={10} />{/snippet}
        </ChoiceMenu>
      {/if}
      {#if info.diagram}
        {const diagram = $derived(info.diagram)}
        {#if isMindmap(diagram.source)}
          <Button
            class="ui-text-btn"
            tip={{ label: "Edit mind map", key: KEYS.edit, detail: "Adds, names and moves nodes on the board; a double-click does the same" }}
            icon="mermaid"
            iconSize={14}
            text="Edit mind map"
            onclick={() => onmindmap(diagram.id)}
          />
        {/if}
        <Button class="ui-text-btn" tip={{ label: "Edit source", ...(!isMindmap(diagram.source) && { key: KEYS.edit }), detail: "Opens the Mermaid editor" }} icon="code" iconSize={14} text="Edit source" onclick={() => oneditor(diagram.id)}>
          {#if diagram.error}<span class="error-dot" role="status" aria-label="The source has an error"></span>{/if}
        </Button>
      {:else if image}
        <Button
          class="ui-text-btn"
          tip={{ label: "Details", detail: popPinnedHere ? "Pinned for this image" : "Name, description and size of the image" }}
          icon="info"
          iconSize={14}
          text="Details"
          aria-expanded={details || popPinnedHere}
          onclick={() => (popPinnedHere ? onshowpinned(image.id) : details ? closeDetails() : (details = true))}
        />
        {#if image.cropping}
          <Button class="ui-text-btn" tip={{ label: "Reset", detail: "Fits the whole picture into the box again" }} icon="undo" iconSize={14} text="Reset" onclick={() => engine.resetCrop()} />
        {:else}
          <Button
            class="ui-text-btn"
            tip={{ label: "Crop", key: KEYS.edit, detail: "Move and scale the picture inside the box; Enter or a click outside ends it" }}
            icon="crop"
            iconSize={14}
            text="Crop"
            onclick={() => engine.cropImage(image.id)}
          />
        {/if}
      {:else if info.frame}
        {const frame = $derived(info.frame)}
        <Button
          class="ui-text-btn"
          tip={{ label: "Grids", detail: popPinnedHere ? "Pinned for this frame" : "The layout grids inside this frame, for everyone" }}
          icon="grid"
          iconSize={14}
          text="Grids"
          aria-expanded={details || popPinnedHere}
          onclick={() => (popPinnedHere ? onshowpinned(frame.id) : details ? closeDetails() : (details = true))}
        />
      {/if}
      {#if style.colors || style.onlyShapes || info.diagram || image || style.area?.onlyFrames}<span class="ui-divider"></span>{/if}
      {#if aligning.length}<MoreMenu items={aligning} option={{ label: KEEP_FIRST.label, on: es.keepFirst, set: (on) => engine.setKeepFirst(on) }} label="Align" icon="align" tip={{ label: "Align", detail: "Lines the objects up or spaces them evenly" }} />{/if}
      <!-- Spelled out for frames alone, whose bar has the room. -->
      {const inWords = $derived(info.selection.contents && info.selection.onlyFrames)}
      <Button class={inWords ? "ui-text-btn" : "ui-icon-btn ui-small"} tip={{ label: deleting, key: KEYS.delete }} icon="trash" iconSize={15} text={inWords ? deleting : undefined} onclick={() => engine.deleteObjects(ids)} />
    {/if}
    <MoreMenu items={more} />
    <Button
      class="ui-icon-btn ui-small ui-pin"
      tip={pinned ? { label: "Unpin and close" } : { label: "Pin here", detail: "Stays open for these objects" }}
      name="Pin the quick bar"
      icon="pin"
      iconSize={14}
      aria-pressed={pinned}
      onclick={togglePin}
    />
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

{#if scaleAt}
  <ScalePopover {engine} {ids} x={scaleAt.x} y={scaleAt.y} bind:size={scaleSize} onclose={() => (scaling = false)} />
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
