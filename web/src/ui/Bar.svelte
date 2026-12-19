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
  import { COLORS, NOTE_COLORS, WIDTHS, type Area, type BoardObject, type Engine, type EngineState } from "../engine";
  import Icon from "./Icon.svelte";
  import ImageDetails from "./ImageDetails.svelte";
  import LinkLine from "./LinkLine.svelte";
  import { barPlace, everyFrame, grab, keepInside, onScreen, popoverPlace, sameRect, type Point, type Rect, type Size } from "./placement";

  let {
    engine,
    state: es,
    ids,
    live,
    pinned,
    at,
    area,
    hidden = false,
    pinnedImages,
    onmove,
    onpin,
    onpinpopover,
    oneditor,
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
    /** The images that have a pinned Details popover. */
    pinnedImages: Set<string>;
    onmove: (at: Point) => void;
    /** Pins the bar at `at`, or unpins it with null. */
    onpin: (at: Point | null) => void;
    /** Pins the Details popover of image `id` at `at`. */
    onpinpopover: (id: string, at: Point) => void;
    oneditor: (id: string) => void;
  } = $props();

  /** The bands the tool bar at the top and the zoom at the bottom take. */
  const BANDS = { top: 60, bottom: 56 };
  const POPOVER_WIDTH = 260;
  /** The objects that take a colour and a width (drawing-style spec). */
  const STYLED = new Set(["stroke", "line", "arrow", "rect", "ellipse", "text"]);

  // --- following the objects ----------------------------------------------------------------

  let box: Area | null = $state(null);
  let busy = $state(false);

  $effect(() => {
    const wanted = ids;
    return untrack(() =>
      everyFrame(() => {
        const next = wanted.length ? engine.boxOf(wanted) : null;
        if (!sameRect(next, box)) box = next;
        const now = engine.busy() || engine.writing();
        if (now !== busy) busy = now;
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
  let notes = $derived(info.selection.onlyNotes);
  let styled = $derived(objects.length > 0 && objects.every((o) => STYLED.has(o.type)));

  /** The value all objects share, or null. */
  function shared<T>(values: T[]): T | null {
    return values.length && values.every((v) => v === values[0]) ? values[0] : null;
  }
  let color = $derived(shared(objects.map((o) => ("color" in o ? o.color : null))));
  let width = $derived(
    shared(objects.map((o) => (o.type === "text" ? (WIDTHS.find((w) => w.textSize === o.size)?.value ?? null) : "width" in o ? o.width : null))),
  );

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

  // --- place ----------------------------------------------------------------------------------

  let barW = $state(0);
  let barH = $state(0);
  let shown = $derived(!hidden && objects.length > 0 && (pinned || (box !== null && onScreen(box, area) && !busy)));
  let auto = $derived(box ? barPlace(box, { w: barW, h: barH }, area, BANDS) : null);
  let bar: Rect | null = $derived.by(() => {
    if (at) return { ...keepInside(at, { w: barW, h: barH }, area), w: barW, h: barH };
    return auto ? { x: auto.x, y: auto.y, w: barW, h: barH } : null;
  });

  // --- the Details popover, while not pinned ----------------------------------------------

  let image = $derived(info.image);
  let details = $state(false);
  let popAt: Point | null = $state(null);
  let popH = $state(0);
  let popPinnedHere = $derived(image !== null && pinnedImages.has(image.id));
  let popShown = $derived(details && shown && image !== null && !popPinnedHere);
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
    if (!image || !pop) return;
    onpinpopover(image.id, { x: pop.x, y: pop.y });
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
    <span class="ui-grip" title="Drag to move" onpointerdown={(e) => grab(e, bar, area, onmove)}><Icon name="grip" size={14} /></span>
    {#if notes || styled}
      <div class="swatches">
        {#each notes ? NOTE_COLORS : COLORS as c (c.value)}
          <button
            type="button"
            class="swatch"
            title={c.name}
            aria-label={c.name}
            aria-pressed={color === c.value}
            onmousedown={keepFocus}
            onclick={() => setColor(c.value)}
          >
            <span style:background={c.value}></span>
          </button>
        {/each}
      </div>
    {/if}
    {#if styled}
      <span class="ui-divider"></span>
      <div class="segments" role="group" aria-label="Width">
        {#each WIDTHS as w (w.value)}
          <button
            type="button"
            title={w.name}
            aria-label={w.name}
            aria-pressed={width === w.value}
            onmousedown={keepFocus}
            onclick={() => setWidth(w.value)}
          >
            <span class="stroke" style:height="{Math.max(1, w.value * 0.75)}px"></span>
          </button>
        {/each}
      </div>
    {/if}
    {#if info.diagram}
      {@const diagram = info.diagram}
      <button type="button" class="text-btn" title="Edit the Mermaid source" onmousedown={keepFocus} onclick={() => oneditor(diagram.id)}>
        <Icon name="code" size={14} />Edit source
        {#if diagram.error}<span class="error-dot" role="status" aria-label="The source has an error"></span>{/if}
      </button>
    {:else if image}
      <button
        type="button"
        class="text-btn"
        title={popPinnedHere ? "The details of this image are pinned" : "Name, description and details of the image"}
        aria-expanded={details || popPinnedHere}
        onmousedown={keepFocus}
        onclick={() => (popPinnedHere ? null : details ? closeDetails() : (details = true))}
      >
        <Icon name="info" size={14} />Details
      </button>
    {/if}
    {#if notes || styled || info.diagram || image}<span class="ui-divider"></span>{/if}
    <button type="button" class="ui-icon-btn ui-small" title="Delete (Del)" aria-label="Delete" onmousedown={keepFocus} onclick={() => engine.deleteObjects(ids)}>
      <Icon name="trash" size={15} />
    </button>
    <button
      type="button"
      class="ui-icon-btn ui-small ui-pin"
      title={pinned ? "Unpin and close" : "Pin here: stays open for these objects"}
      aria-label="Pin the quick bar"
      aria-pressed={pinned}
      onmousedown={keepFocus}
      onclick={togglePin}
    >
      <Icon name="pin" size={14} />
    </button>
  </div>
{/if}

{#if popShown && pop && image}
  <ImageDetails
    {engine}
    {image}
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

  .swatches {
    display: flex;
    gap: 1px;
  }

  .swatch {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: transparent;
    cursor: pointer;
  }

  .swatch:hover {
    background: var(--ui-hover);
  }

  .swatch span {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  }

  .swatch[aria-pressed="true"] {
    box-shadow: inset 0 0 0 1.5px var(--ui-accent);
  }

  .segments {
    display: flex;
    padding: 2px;
    border-radius: var(--ui-radius);
    background: var(--ui-field);
  }

  .segments button {
    display: grid;
    place-items: center;
    width: 28px;
    height: 20px;
    padding: 0 5px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
  }

  .segments button[aria-pressed="true"] {
    background: #fff;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .stroke {
    width: 100%;
    border-radius: 3px;
    background: var(--ui-text-2);
  }

  .segments button[aria-pressed="true"] .stroke {
    background: var(--ui-text);
  }

  .text-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    cursor: pointer;
  }

  .text-btn:hover,
  .text-btn[aria-expanded="true"] {
    background: var(--ui-hover);
  }

  .text-btn[aria-expanded="true"] {
    color: var(--ui-accent);
  }

  .error-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #e03131;
  }
</style>
