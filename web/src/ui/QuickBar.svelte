<script lang="ts">
  // The quick bars and their popovers (see Bar.svelte): the selection's bar, and the bars and
  // Details and Grids popovers pinned for their own objects. A pinned panel goes away when it is
  // unpinned (a bar takes the popovers pinned from it along), when a tool other than Select
  // and Lasso is picked, and when its objects are gone, whoever removed them. Pins and places
  // last for the page visit only.
  import { untrack } from "svelte";
  import type { Engine, EngineState } from "../engine";
  import Bar from "./Bar.svelte";
  import type { StyleAction } from "./copiedStyle";
  import PinnedDetails from "./PinnedDetails.svelte";
  import type { Point } from "./placement";

  let {
    engine,
    state: es,
    width,
    height,
    editing,
    away,
    oneditor,
    onconvert,
    onmindmap,
    onexport,
    onstyle,
    ontomermaid,
  }: {
    engine: Engine;
    state: EngineState;
    /** The size of the board's area, which the bars and popovers stay inside. */
    width: number;
    height: number;
    /** Whether a mind map is edited on the board, whose bar takes the place of the selection's. */
    editing: boolean;
    /** Zen Mode: nothing shows, and what is pinned comes back afterwards (page-layout spec, "Leave Zen Mode"). */
    away: boolean;
    oneditor: (id: string) => void;
    /** Adds the flowchart of the diagram `id` as shapes beside it. */
    onconvert: (id: string) => void;
    onmindmap: (id: string) => void;
    onexport: () => void;
    onstyle: (what: StyleAction, ids: string[]) => void;
    ontomermaid: (ids: string[]) => void;
  } = $props();

  interface PinnedBar {
    key: number;
    ids: string[];
    at: Point;
  }

  interface PinnedPopover {
    key: number;
    /** The pinned bar it was opened from, or null for the selection's bar. */
    parent: number | null;
    /** The image or frame it shows. */
    id: string;
    at: Point;
  }

  let area = $derived({ w: width, h: height });
  let nextKey = 1;
  let selection: string[] = $state([]);
  /** Where the selection's bar was dropped, until the selection changes. */
  let liveAt: Point | null = $state(null);
  let bars: PinnedBar[] = $state([]);
  let popovers: PinnedPopover[] = $state([]);

  const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

  $effect(() => {
    void es;
    untrack(() => {
      const next = engine.getSelection();
      if (next.join(",") !== selection.join(",")) {
        selection = next;
        liveAt = null;
      }
      // A tool that draws ends every pin.
      if (es.tool !== "select" && es.tool !== "lasso") {
        if (bars.length) bars = [];
        if (popovers.length) popovers = [];
        return;
      }
      // Objects that are gone take their panels along.
      if (!bars.length && !popovers.length) return;
      const present = new Set(engine.getObjectIds());
      if (bars.some((b) => b.ids.some((id) => !present.has(id)))) {
        bars = bars.flatMap((b) => {
          const ids = b.ids.filter((id) => present.has(id));
          return ids.length ? [{ ...b, ids }] : [];
        });
      }
      if (popovers.some((p) => !present.has(p.id))) popovers = popovers.filter((p) => present.has(p.id));
    });
  });

  /** The selection already has a pinned bar: no second one for it. */
  let selectionPinned = $derived(bars.some((b) => sameSet(b.ids, selection)));
  let pinnedPopovers = $derived(new Set(popovers.map((p) => p.id)));

  function pinLive(at: Point | null): void {
    if (!at || !selection.length) return;
    const key = nextKey++;
    bars = [...bars, { key, ids: [...selection], at }];
    // Popovers pinned from the selection's bar now belong to the pinned one.
    popovers = popovers.map((p) => (p.parent === null && selection.includes(p.id) ? { ...p, parent: key } : p));
    liveAt = null;
  }

  function unpin(key: number): void {
    bars = bars.filter((b) => b.key !== key);
    popovers = popovers.filter((p) => p.parent !== key);
  }

  /** The pinned popover that flashes for a moment after Details asked for it. */
  let flashing: number | null = $state(null);
  let flashTimer = 0;

  /** Brings the pinned popover of image or frame `id` to the front, drawn last, with a short highlight. */
  function showPinned(id: string): void {
    const found = popovers.find((p) => p.id === id);
    if (!found) return;
    popovers = [...popovers.filter((p) => p !== found), found];
    flashing = null;
    clearTimeout(flashTimer);
    requestAnimationFrame(() => (flashing = found.key));
    flashTimer = window.setTimeout(() => (flashing = null), 700);
  }

  function pinPopover(parent: number | null, id: string, at: Point): void {
    popovers = [...popovers.filter((p) => p.id !== id), { key: nextKey++, parent, id, at }];
  }
</script>

{#each away ? [] : bars as b (b.key)}
  <Bar
    {engine}
    state={es}
    ids={b.ids}
    live={false}
    pinned={true}
    at={b.at}
    {area}
    {pinnedPopovers}
    onmove={(at) => (b.at = at)}
    onpin={() => unpin(b.key)}
    onpinpopover={(id, at) => pinPopover(b.key, id, at)}
    onshowpinned={showPinned}
    {oneditor}
    {onconvert}
    {onmindmap}
    {onexport}
    {onstyle}
    {ontomermaid}
  />
{/each}
{#each away ? [] : popovers as p (p.key)}
  <PinnedDetails
    {engine}
    state={es}
    id={p.id}
    at={p.at}
    {area}
    flash={flashing === p.key}
    onmove={(at) => (p.at = at)}
    onunpin={() => (popovers = popovers.filter((q) => q.key !== p.key))}
  />
{/each}
<!-- The selection's bar last, over the pinned panels. -->
<Bar
  {engine}
  state={es}
  ids={selection}
  live={true}
  pinned={false}
  at={liveAt}
  {area}
  hidden={selectionPinned || editing || away}
  {pinnedPopovers}
  onmove={(at) => (liveAt = at)}
  onpin={pinLive}
  onpinpopover={(id, at) => pinPopover(null, id, at)}
  onshowpinned={showPinned}
  {oneditor}
  {onconvert}
  {onmindmap}
  {onexport}
  {onstyle}
  {ontomermaid}
/>
