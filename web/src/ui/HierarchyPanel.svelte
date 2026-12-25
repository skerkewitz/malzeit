<script lang="ts">
  // The hierarchy of the board (hierarchy spec): the board as a tree, docked at the left or as a floating window, and the button on the
  // left edge that opens it. The engine makes the tree and says what a drop does; the rows are in hierarchyRows.ts.
  import { untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import type { Engine, EngineState, TreeNode, TreePlace } from "../engine";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { pinnedRows, ROW, rowsOf, runKey, wayTo, type Pinned, type Row } from "./hierarchyRows";
  import { ICONS, type IconName } from "./icons";
  import { ownKeys } from "./keepFocus";
  import { hierarchyPanel } from "./overBoard.svelte";
  import { grab, keepInside, type Point, type Rect, type Size } from "./placement";
  import { tooltip } from "./tooltip.svelte";

  let { engine, state: es, area, docked, away }: {
    engine: Engine;
    state: EngineState;
    /** The size of the board's area. */
    area: Size;
    /** Where the docked panel goes. */
    docked: Rect;
    /** Zen Mode, or a mind map is edited: nothing shows, and an open panel comes back afterwards. */
    away: boolean;
  } = $props();

  type Version = "docked" | "floating";
  const KEY = "malzeit.hierarchy";
  /** The least height of the floating panel. */
  const LEAST = 160;

  /** The version, and the place and height of the floating panel, as this browser had them last. */
  function load(): { version: Version; at: Point; height: number } {
    let kept: { version?: unknown; x?: unknown; y?: unknown; height?: unknown } = {};
    try {
      kept = (JSON.parse(localStorage.getItem(KEY) ?? "{}") as typeof kept | null) ?? {};
    } catch {
      // Storage can be disabled, or hold something else.
    }
    const number = (v: unknown, otherwise: number) => (typeof v === "number" && Number.isFinite(v) ? v : otherwise);
    return { version: kept.version === "floating" ? "floating" : "docked", at: { x: number(kept.x, 60), y: number(kept.y, 110) }, height: number(kept.height, 420) };
  }
  const kept = load();
  let shown = $state(false);
  let version: Version = $state(kept.version);
  let at: Point = $state(kept.at);
  let height = $state(kept.height);
  $effect(() => {
    const now = JSON.stringify({ version, x: at.x, y: at.y, height });
    try {
      localStorage.setItem(KEY, now);
    } catch {
      // Storage can be disabled; the choice then lasts until the page is reloaded.
    }
  });

  const size = $derived({ w: docked.w, h: version === "docked" ? docked.h : Math.min(Math.max(LEAST, height), area.h - 8) });
  const place = $derived(version === "docked" ? docked : keepInside(at, size, area, 4));
  $effect.pre(() => {
    hierarchyPanel.at = shown && !away && version === "docked" ? docked : null;
  });
  $effect(() => () => void (hierarchyPanel.at = null));
  /** What the docked panel covers of the board. */
  const covered = $derived(version === "docked" ? 2 * docked.x + docked.w : 0);

  let tree: TreeNode[] = $state.raw([]);
  $effect(() => {
    if (!shown) return;
    const read = () => (tree = engine.tree());
    read();
    return engine.onBoardChange(read);
  });

  const open = new SvelteSet<string>();
  const rows = $derived(rowsOf(tree, open));

  const selected = $derived.by(() => {
    void es;
    return new Set(engine.getSelection());
  });
  const isSelected = (n: TreeNode) => n.ids.every((id) => selected.has(id));

  // --- the selection of the board shows in the tree ---
  let list: HTMLDivElement | undefined = $state();
  /** The selection the tree has shown already, and the frames and groups it was in: only another one is
   * scrolled to. One made here counts as shown. */
  let own = "";
  const shownAs = (ids: string[]) => (ids.length ? `${ids.join()} in ${wayTo(tree, ids[0])?.map((n) => n.id).join()}` : "");
  const selectionKey = $derived(shownAs([...selected]));
  $effect(() => {
    const now = selectionKey;
    if (!shown) return;
    untrack(() => {
      if (now === own) return;
      own = now;
      if (!now) return;
      const way = wayTo(tree, [...selected][0]);
      if (!way) return;
      for (const n of way.slice(0, -1)) if (!isSelected(n)) open.add(n.id);
      const goal = way.find(isSelected) ?? way[way.length - 1];
      way.forEach((n, i) => {
        const parent = way[i - 1] ?? null;
        if (n.kind !== "frame" && !(parent && isSelected(parent))) open.add(runKey(parent?.children ?? tree, n, parent));
      });
      requestAnimationFrame(() => showRow(goal.id));
    });
  });

  function showRow(id: string): void {
    const i = rows.findIndex((r) => r.key === id);
    if (!list || i < 0) return;
    const y = i * ROW;
    if (y < list.scrollTop + rows[i].depth * ROW || y + ROW > list.scrollTop + list.clientHeight) list.scrollTop = y - list.clientHeight / 2 + ROW / 2;
  }

  // Only the rows in sight are made: a board can have thousands.
  let scrolled = $state(0);
  let listHeight = $state(0);
  const first = $derived(Math.max(0, Math.floor(scrolled / ROW) - 4));
  const visible = $derived(rows.slice(first, first + Math.ceil(listHeight / ROW) + 8));

  const pinned = $derived(pinnedRows(rows, scrolled, listHeight));

  /** Scrolls to the row of a pinned one, below those that are pinned around it. */
  function goTo({ row, index }: Pinned): void {
    if (list) list.scrollTop = (index - row.depth) * ROW;
  }

  // --- click and drag ---
  /** The row a range with Shift starts at. */
  let from: string | null = null;

  function toggle(key: string): void {
    if (!open.delete(key)) open.add(key);
  }

  function pick(row: Row, e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }): void {
    if (!row.node) return toggle(row.key);
    engine.finishWriting();
    let ids = row.node.ids;
    const start = rows.findIndex((r) => r.key === from);
    if (e.shiftKey && start >= 0) {
      const end = rows.indexOf(row);
      ids = rows.slice(Math.min(start, end), Math.max(start, end) + 1).flatMap((r) => r.node?.ids ?? []);
    } else {
      from = row.key;
      if (e.ctrlKey || e.metaKey) ids = isSelected(row.node) ? [...selected].filter((id) => !row.node!.ids.includes(id)) : [...selected, ...row.node.ids];
    }
    engine.select([...new Set(ids)]);
    own = shownAs(engine.getSelection());
    if (!e.shiftKey && !e.ctrlKey && !e.metaKey) engine.reveal(row.node.ids, covered);
  }

  interface Target {
    to: TreePlace;
    /** Where the line shows, or the row that takes it. */
    line: { y: number; depth: number } | null;
    into: string | null;
    says: string;
    refused: boolean;
  }
  let drag: { nodes: TreeNode[]; x: number; y: number; target: Target | null } | null = $state.raw(null);

  /** What a drop at `clientY` does. */
  function targetAt(clientY: number, nodes: TreeNode[]): Target | null {
    if (!list) return null;
    const box = list.getBoundingClientRect();
    if (clientY < box.top - ROW || clientY > box.bottom + ROW) return null;
    const y = clientY - box.top + list.scrollTop;
    const i = Math.max(0, Math.floor(y / ROW));
    // A pinned row takes the drop as a whole; what is under it cannot be seen.
    const pin = [...pinned].reverse().find(({ top }) => clientY >= box.top + top && clientY < box.top + top + ROW);
    const row = pin?.row ?? rows[i];
    const part = pin ? 0.5 : y / ROW - i;
    /** The child of `parent` in front of `node`, or null. */
    const before = (parent: TreeNode | null, node: TreeNode) => {
      const all = parent?.children ?? tree;
      return all[all.indexOf(node) - 1]?.id ?? null;
    };
    const done = (to: TreePlace, line: Target["line"], into: string | null): Target => {
      const reason = engine.moveInTree(nodes.map((n) => n.id), to, true);
      const parent = to.parent === null ? "the board" : (rows.find((r) => r.key === to.parent)?.node?.label ?? "");
      const same = nodes.every((n) => (to.parent === null ? tree : (rows.find((r) => r.key === to.parent)?.node?.children ?? [])).includes(n));
      return { to, line, into, refused: reason !== null, says: reason ?? (same ? "Change the order" : to.parent === null ? "Out of the frame, onto the board" : `Into ${parent}`) };
    };
    if (!row) return done({ parent: null, behind: tree.at(-1)?.id ?? null }, { y: rows.length * ROW, depth: 0 }, null);
    if (!row.node) {
      // In front of the run, or behind it: its first row when it is open.
      const [a, z] = [row.run[0], row.run[row.run.length - 1]];
      const [parent, inFront] = [row.parent?.id ?? null, part < 0.5];
      if (inFront || row.open) return done({ parent, behind: before(row.parent, a) }, { y: (inFront ? i : i + 1) * ROW, depth: row.depth + (inFront ? 0 : 1) }, null);
      return done({ parent, behind: z.id }, { y: (i + 1) * ROW, depth: row.depth }, null);
    }
    const { node, parent, depth } = row;
    const holds = node.kind !== "object";
    if (part < (holds ? 0.25 : 0.5)) return done({ parent: parent?.id ?? null, behind: before(parent, node) }, { y: i * ROW, depth }, null);
    if (holds && part < 0.75) return done({ parent: node.id }, null, row.key);
    if (row.open) return done({ parent: node.id, behind: null }, { y: (i + 1) * ROW, depth: depth + 1 }, null);
    return done({ parent: parent?.id ?? null, behind: node.id }, { y: (i + 1) * ROW, depth }, null);
  }

  function press(e: PointerEvent, row: Row, clicked: () => void = () => {}): void {
    if (e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY };
    const rowElement = e.currentTarget as HTMLElement;
    const { node } = row;
    let timer = 0;
    let last = start;
    const update = () => {
      if (drag) drag = { ...drag, ...last, target: targetAt(last.y, drag.nodes) };
    };
    const scroll = () => {
      if (!drag || !list) return;
      const box = list.getBoundingClientRect();
      const by = last.y < box.top + (pinned.length ? 6 : 24) ? -8 : last.y > box.bottom - 24 ? 8 : 0;
      const was = list.scrollTop;
      if (by) list.scrollTop += by;
      if (list.scrollTop !== was) update();
      timer = requestAnimationFrame(scroll);
    };
    const move = (m: PointerEvent) => {
      last = { x: m.clientX, y: m.clientY };
      if (!drag) {
        if (!node || Math.hypot(last.x - start.x, last.y - start.y) < 5) return;
        // The selection goes along when the pressed row is part of it.
        const all: TreeNode[] = [];
        const walk = (nodes: TreeNode[]) => nodes.forEach((n) => (isSelected(n) ? all.push(n) : walk(n.children)));
        walk(tree);
        drag = { nodes: isSelected(node) && all.includes(node) ? all : [node], ...last, target: null };
        timer = requestAnimationFrame(scroll);
      }
      update();
    };
    const end = (drop: boolean) => {
      cancelAnimationFrame(timer);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key, true);
      const was = drag;
      drag = null;
      if (!was) {
        if (!drop) return;
        pick(row, e);
        return clicked();
      }
      if (!drop || !was.target || was.target.refused) return;
      const { to } = was.target;
      if (to.parent !== null) open.add(to.parent);
      engine.moveInTree(was.nodes.map((n) => n.id), to);
      engine.reveal(was.nodes.flatMap((n) => n.ids), covered);
    };
    const up = (u: PointerEvent) => {
      // A press that ends beside its row is no click.
      if (!drag && !rowElement.contains(document.elementFromPoint(u.clientX, u.clientY))) return end(false);
      end(true);
    };
    const cancel = () => end(false);
    const key = (k: KeyboardEvent) => {
      if (k.key !== "Escape") return;
      k.preventDefault();
      k.stopPropagation();
      end(false);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key, true);
  }

  function resize(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    const grip = e.currentTarget as HTMLElement;
    const by = height - e.clientY;
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove = (m) => (height = Math.max(LEAST, Math.min(area.h - place.y - 4, by + m.clientY)));
    grip.onpointerup = grip.onpointercancel = () => (grip.onpointermove = null);
  }

  function iconOf(n: TreeNode): IconName {
    if (n.kind !== "object") return n.kind;
    const o = n.object;
    if (o.type === "shape") return Object.hasOwn(ICONS, o.shape) ? (o.shape as IconName) : "shapes";
    if (o.type === "connector") return (o.startHead ?? "none") === "none" && (o.endHead ?? "none") === "none" ? "line" : "arrow";
    const others: Record<string, IconName> = { text: "text", note: "note", mermaid: "mermaid", image: "image" };
    const icon = others[o.type] ?? "pen";
    return Object.hasOwn(ICONS, icon) ? icon : "shapes";
  }
</script>

{#snippet content(row: Row, fold: () => void)}
  {const n = $derived(row.node)}
  {#if !n || n.children.length}
    <button type="button" class={["fold", { open: row.open }]} tabindex="-1" aria-label={row.open ? "Fold" : "Unfold"} onkeydown={ownKeys} onpointerdown={(e) => e.stopPropagation()} onclick={fold}><Icon name="chevronDown" size={12} /></button>
  {:else}<span class="fold"></span>{/if}
  {#if n}
    <Icon name={iconOf(n)} size={14} />
    <span class="words">
      <span class="label">{n.label}</span>
      {#if n.kind === "group"}<span class="id">{n.ids.length} objects</span>
      {:else}<span class="id mono" {@attach tooltip(() => ({ label: n.id }))}>{n.id.slice(0, 8)}</span>{/if}
    </span>
    {#if n.locked}<Icon name="lock" size={12} />{/if}
  {:else}
    <Icon name="shapes" size={14} />
    <span class="words"><span class="label">{row.parent ? "Beside the frames in it" : "Outside the frames"}</span><span class="id">{row.run.length} entries</span></span>
  {/if}
{/snippet}

{#if !away}
  {#if !shown}
    <div class="opener ui-panel" style:top="{Math.round(area.h / 2) - 18}px">
      <Button class="ui-icon-btn" tip={{ label: "Hierarchy", detail: "What is on the board, as a tree" }} icon="tree" onclick={() => (shown = true)} />
    </div>
  {:else}
    <div class={["hierarchy ui-panel", version]} role="region" aria-label="Hierarchy" style:left="{place.x}px" style:top="{place.y}px" style:width="{size.w}px" style:height="{size.h}px">
      <div class="head">
        {#if version === "floating"}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <span class="ui-grip" onpointerdown={(e) => grab(e, { ...place, ...size }, area, (to) => (at = to))}><Icon name="grip" size={14} /></span>
        {/if}
        <strong>Hierarchy</strong>
        <div class="versions" role="group" aria-label="Where the hierarchy is">
          {#each ["docked", "floating"] as const as v (v)}
            <button type="button" aria-pressed={version === v} onclick={() => (version = v)}>{v === "docked" ? "Docked" : "Floating"}</button>
          {/each}
        </div>
        <Button class="ui-icon-btn ui-small" tip={{ label: "Close" }} name="Close the hierarchy" icon="close" iconSize={14} onclick={() => (shown = false)} />
      </div>
      <div class="list" role="tree" aria-label="Objects, front first" aria-multiselectable="true" bind:this={list} bind:clientHeight={listHeight} onscroll={(e) => (scrolled = e.currentTarget.scrollTop)}>
        <!-- Once more for the eye and the mouse; the tree itself has these rows. -->
        <div class="pins" aria-hidden="true">
          {#each pinned as pin (pin.row.key)}
            {const n = $derived(pin.row.node)}
            <div
              role="presentation"
              class={["row", { selected: n && isSelected(n), into: drag?.target?.into === pin.row.key, refused: drag?.target?.refused }]}
              style:top="{pin.top}px"
              style:padding-left="{6 + pin.row.depth * 14}px"
              style:z-index={-pin.row.depth}
              onmousedown={(e) => e.preventDefault()}
              onpointerdown={(e) => press(e, pin.row, () => goTo(pin))}
            >
              {@render content(pin.row, () => {
                goTo(pin);
                toggle(pin.row.key);
              })}
            </div>
          {/each}
        </div>
        <div class="all" style:height="{rows.length * ROW}px">
          {#each visible as row, i (row.key)}
            {const n = $derived(row.node)}
            <div
              class={["row", { selected: n && isSelected(n), into: drag?.target?.into === row.key, refused: drag?.target?.refused, dragged: n && drag?.nodes.includes(n) }]}
              role="treeitem"
              tabindex="-1"
              aria-level={row.depth + 1}
              aria-selected={n ? isSelected(n) : false}
              aria-expanded={!n || n.children.length ? row.open : undefined}
              style:top="{(first + i) * ROW}px"
              style:padding-left="{6 + row.depth * 14}px"
              onmousedown={(e) => e.preventDefault()}
              onpointerdown={(e) => press(e, row)}
            >
              {@render content(row, () => toggle(row.key))}
            </div>
          {/each}
          {#if drag?.target?.line}
            <div class={["line", { refused: drag.target.refused }]} style:top="{drag.target.line.y - 1}px" style:left="{10 + drag.target.line.depth * 14}px"></div>
          {/if}
        </div>
        {#if !rows.length}<p>The board is empty.</p>{/if}
      </div>
      {#if version === "floating"}<div class="resize" role="separator" aria-label="Height" onpointerdown={resize}></div>{/if}
    </div>
  {/if}
{/if}
{#if drag}
  <div class={["says ui-panel", { refused: drag.target?.refused }]} style:left="{drag.x + 14}px" style:top="{drag.y + 14}px">
    {drag.nodes.length === 1 ? drag.nodes[0].label : `${drag.nodes.length} entries`}{#if drag.target}<span>{drag.target.says}</span>{/if}
  </div>
{/if}

<style>
  .opener {
    position: absolute;
    left: 0;
    padding: 4px;
    border-radius: 0 var(--ui-panel-radius) var(--ui-panel-radius) 0;
  }

  .hierarchy {
    position: absolute;
    display: flex;
    flex-direction: column;
  }

  .head {
    display: flex;
    flex: none;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 5px 0 10px;
    border-bottom: 1px solid var(--ui-line);
  }

  .floating .head {
    padding-left: 5px;
  }

  .versions {
    display: flex;
    margin-left: auto;
    border-radius: 5px;
    background: var(--ui-field);
  }

  .versions button {
    padding: 3px 6px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--ui-text-2);
    font: inherit;
    font-size: var(--ui-small);
    cursor: pointer;
  }

  .versions button[aria-pressed="true"] {
    background: var(--ui-surface);
    box-shadow: var(--ui-raise);
    color: var(--ui-text);
  }

  .list {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden auto;
  }

  .all {
    position: relative;
  }

  .pins {
    position: sticky;
    z-index: 1;
    top: 0;
    height: 0;
  }

  .pins .row {
    background: var(--ui-surface);
  }

  .pins .row:hover {
    background: var(--ui-hover);
  }

  .pins .row.selected {
    background: var(--ui-accent-soft);
  }

  .pins .row:last-child {
    box-shadow: 0 1px 0 var(--ui-line), 0 3px 4px -2px rgba(0, 0, 0, 0.12);
  }

  .pins .row.into {
    box-shadow: inset 0 0 0 2px var(--ui-accent);
  }

  .row {
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    box-sizing: border-box;
    height: 38px; /* ROW */
    padding-right: 8px;
    cursor: default;
  }

  .row :global(svg) {
    flex: none;
    color: var(--ui-text-2);
  }

  .row:hover {
    background: var(--ui-hover);
  }

  .row.selected {
    background: var(--ui-accent-soft);
  }

  .row.dragged {
    opacity: 0.45;
  }

  .row.into {
    box-shadow: inset 0 0 0 2px var(--ui-accent);
  }

  .row.into.refused {
    box-shadow: inset 0 0 0 2px var(--ui-error);
  }

  .fold {
    display: grid;
    flex: none;
    place-items: center;
    width: 16px;
    height: 24px;
    padding: 0;
    border: 0;
    background: none;
    transform: rotate(-90deg);
  }

  .fold.open {
    transform: none;
  }

  .words {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .id {
    align-self: flex-start;
    color: var(--ui-text-3);
    font-size: 10px;
    line-height: 1.2;
  }

  .mono {
    font-family: var(--ui-mono);
  }

  .line {
    position: absolute;
    right: 6px;
    height: 2px;
    border-radius: 1px;
    background: var(--ui-accent);
    pointer-events: none;
  }

  .line.refused {
    background: var(--ui-error);
  }

  p {
    margin: 12px;
    color: var(--ui-text-2);
  }

  .resize {
    position: absolute;
    right: 0;
    bottom: -4px;
    left: 0;
    height: 8px;
    cursor: ns-resize;
    touch-action: none;
  }

  .says {
    position: fixed;
    z-index: 10;
    max-width: 260px;
    padding: 5px 8px;
    pointer-events: none;
  }

  .says span {
    display: block;
    color: var(--ui-text-2);
    font-size: var(--ui-small);
  }

  .says.refused span {
    color: var(--ui-error);
  }
</style>
