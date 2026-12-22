<script lang="ts">
  // The mind map editor on the board (mindmap-editor spec): Mermaid draws the map, and this lays
  // an area over each node of the drawing and turns every action into a small edit of the source
  // (ADR-6HX1JT4X). While it is open it has the quick bar's place with the shapes of the
  // selected node, and shows its keys at the bottom. App.svelte loads this file, and Mermaid's
  // parser with it, only for a mind map.
  import { onDestroy, onMount, untrack } from "svelte";
  import { isMindmap, type Engine, type EngineState } from "../engine";
  import { addChild, addSibling, mindmapNodes, moveUnder, remove, rename, reorder, setShape, type Edit, type MindmapNode, type MindmapShape } from "../engine/mindmap";
  import { DiagramEdit, enqueue, sourceOf } from "./diagramEdit";
  import { drawnNodes } from "./drawnNodes";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import { keyLabel } from "./keys";
  import { BANDS, barPlace, followDrawn, onScreen, sameRect, type Point, type Rect, type Size } from "./placement";
  import { tooltip } from "./tooltip";

  let {
    engine,
    state: es,
    id,
    board,
    area,
    start,
    onclose,
    onsource,
  }: {
    engine: Engine;
    state: EngineState;
    /** The mind map; it is the one selected object. */
    id: string;
    /** The board's element, which takes the wheel and the middle button over the nodes. */
    board: HTMLElement;
    area: Size;
    /** Where the double-click was that opened the editor: the node there is selected first. */
    start: Point | null;
    onclose: () => void;
    /** Closes this editor and opens the source editor. */
    onsource: () => void;
  } = $props();

  /** The source as edited; the board follows as soon as Mermaid has drawn it. */
  let source = $state(untrack(() => sourceOf(engine, id)));
  let selected = $state(0);
  /** The name being written: its edit, and what comes back with Escape. */
  let naming: { edit: DiagramEdit; before: string; back: number; added: boolean } | null = $state.raw(null);
  let text = $state("");
  let drag: { from: number; x: number; y: number; moved: boolean; target: number | null } | null = $state.raw(null);
  /** The edits not yet recorded. While there are any, `source` is ahead of the board. */
  let open = $state(0);

  let layer: HTMLDivElement | undefined = $state();
  let field: HTMLInputElement | undefined = $state();

  const nodes = $derived(mindmapNodes(source));

  // --- where the nodes are ----------------------------------------------------------------------

  /** The drawing on the board and its box there. */
  let shown = $state.raw<{ svg: string; width: number; box: Rect } | null>(null);
  let panning = $state(false);

  function follow(): void {
    const now = engine.drawingOf(id);
    if (now && (now.drawing.svg !== shown?.svg || !sameRect(now.box, shown.box))) shown = { svg: now.drawing.svg, width: now.drawing.width, box: now.box };
    panning = engine.busy();
  }

  const zoom = $derived(shown ? shown.box.w / shown.width : 1);

  /** Each node's box on the board; null while its drawing is not there yet. */
  const boxes = $derived.by((): (Rect | null)[] => {
    if (!shown) return nodes.map(() => null);
    const { box, svg } = shown;
    const drawn = drawnNodes(svg).boxes;
    return nodes.map((n) => {
      const b = drawn.get(n.id);
      return b ? { x: box.x + b.x * zoom, y: box.y + b.y * zoom, w: b.w * zoom, h: b.h * zoom } : null;
    });
  });

  function nodeAt(p: Point): number | null {
    const i = boxes.findIndex((b) => b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    return i < 0 ? null : i;
  }

  const onBoard = (e: MouseEvent): Point => {
    const at = board.getBoundingClientRect();
    return { x: e.clientX - at.left, y: e.clientY - at.top };
  };

  // --- changing the source ----------------------------------------------------------------------

  /** Counts the work of `done` as open until it is recorded. */
  function track(done: Promise<unknown>): void {
    open++;
    void done.then(() => open--);
  }

  function show(edit: DiagramEdit, next: string): void {
    source = next;
    edit.show(() => next);
  }

  /** One action as one step in the history. */
  function act(next: Edit): void {
    if (next.source === source) return;
    const edit = new DiagramEdit(engine, id);
    show(edit, next.source);
    track(edit.end());
    selected = next.select;
  }

  /** Undo or redo: after what is still being drawn, and with the name being written confirmed. */
  export function history(step: () => void): void {
    finishName(true);
    track(enqueue(step));
  }

  // --- names --------------------------------------------------------------------------------------

  function startName(edit: DiagramEdit, value: string, before: string, back: number, added: boolean): void {
    naming = { edit, before, back, added };
    text = value;
    // At once, so that keys pressed before the node is drawn already land in the field.
    field!.value = value;
    field!.focus();
    field!.select();
  }

  function add(how: typeof addChild): void {
    const before = source;
    const back = selected;
    const next = how(source, selected, "");
    const edit = new DiagramEdit(engine, id);
    show(edit, next.source);
    selected = next.select;
    startName(edit, "", before, back, true);
  }

  const startRename = (value: string) => startName(new DiagramEdit(engine, id), value, source, selected, false);

  function onInput(): void {
    if (!naming) return;
    text = field!.value;
    // An emptied name keeps its place until it is confirmed or taken back.
    show(naming.edit, rename(source, selected, text));
  }

  function finishName(keep: boolean): void {
    if (!naming) return;
    const { edit, before, back } = naming;
    naming = null;
    if (!keep || !text.trim()) {
      source = before;
      selected = back;
      edit.takeBack();
    }
    track(edit.end());
  }

  /** Whether a held key repeats an action that should happen once. */
  const heldDown = (e: KeyboardEvent) => e.repeat && (e.key === "Enter" || e.key === "Tab");

  function onFieldKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === "Enter" || e.key === "Escape" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      if (heldDown(e)) return;
      const goOn = e.key === "Tab" && text.trim() !== "";
      finishName(e.key !== "Escape");
      layer?.focus();
      if (goOn) add(addChild);
    }
  }

  // --- keys on a selected node -------------------------------------------------------------------

  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  /** The nearest node in a direction, sideways distance counting double. */
  function neighbour([dx, dy]: [number, number]): number {
    const from = boxes[selected];
    if (!from) return selected;
    let best = selected;
    let least = Infinity;
    boxes.forEach((b, i) => {
      if (!b || i === selected) return;
      const x = b.x + b.w / 2 - from.x - from.w / 2;
      const y = b.y + b.h / 2 - from.y - from.h / 2;
      const ahead = x * dx + y * dy;
      const distance = ahead + 2 * (Math.abs(x * dy) + Math.abs(y * dx));
      if (ahead > 4 && distance < least) {
        least = distance;
        best = i;
      }
    });
    return best;
  }

  /** While Space is held the board takes the pointer, to be panned. */
  let spaceDown = $state(false);

  /** A key that writes: also one typed with AltGr, and the first of an accent or an input method. */
  function writes(e: KeyboardEvent): boolean {
    if (e.key === "Dead" || e.key === "Process") return true;
    return e.key.length === 1 && ((!e.ctrlKey && !e.metaKey && !e.altKey) || e.getModifierState("AltGraph"));
  }

  function onKey(e: KeyboardEvent): void {
    if (e.key === " ") spaceDown = true;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === "z" || key === "y")) {
      e.preventDefault();
      e.stopPropagation();
      history(() => (key === "z" && !e.shiftKey ? engine.undo() : engine.redo()));
      return;
    }
    const typed = writes(e);
    // Zoom and the like, and Space to pan, stay the board's.
    if (e.key === " " || e.key === "Shift" || e.key === "Alt" || ((e.ctrlKey || e.metaKey) && !typed)) return;
    e.stopPropagation();
    if (typed) {
      // The key itself goes on into the field, which has the focus from here on.
      startRename("");
      return;
    }
    if (e.key === "Tab" && e.shiftKey) return;
    if (heldDown(e)) e.preventDefault();
    else if (e.key === "Tab") add(addChild);
    else if (e.key === "Enter") add(addSibling);
    else if (e.key === "F2") startRename(nodes[selected].label);
    else if (e.key === "Delete" || e.key === "Backspace") act(remove(source, selected));
    else if (e.key === "Escape") {
      if (drag) drag = null;
      else onclose();
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) act(reorder(source, selected, e.key === "ArrowUp" ? -1 : 1));
    else if (ARROWS[e.key]) selected = neighbour(ARROWS[e.key]);
    else return;
    e.preventDefault();
  }

  // --- the pointer ---------------------------------------------------------------------------------

  function onDown(e: PointerEvent, i: number): void {
    e.preventDefault();
    if (e.button === 1) {
      // The middle button pans, also from a node.
      [...board.querySelectorAll("canvas")].at(-1)?.dispatchEvent(new PointerEvent(e.type, e));
      return;
    }
    if (e.button !== 0) return;
    finishName(true);
    // Confirming an empty new node takes it away again, and the places in the list with it.
    selected = nodeAt(onBoard(e)) ?? Math.min(i, nodes.length - 1);
    layer?.focus();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag = { from: selected, ...onBoard(e), moved: false, target: null };
  }

  /** How far the pointer moves before a press is a drag, in pixels. */
  const DRAG_START = 5;

  function onMove(e: PointerEvent): void {
    if (!drag || drag.from === 0) return;
    const p = onBoard(e);
    if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) <= DRAG_START) return;
    const over = nodeAt(p);
    const inside = over !== null && over >= drag.from && over < nodes[drag.from].end;
    drag = { from: drag.from, ...p, moved: true, target: inside ? null : over };
  }

  function onUp(): void {
    const done = drag;
    drag = null;
    if (done?.moved && done.target !== null) act(moveUnder(source, done.from, done.target));
  }

  function onWheel(e: WheelEvent): void {
    e.preventDefault();
    board.dispatchEvent(new WheelEvent(e.type, e));
  }

  // --- the bar -------------------------------------------------------------------------------------

  const SHAPES: { shape: MindmapShape; name: string; icon: IconName }[] = [
    { shape: "default", name: "Underlined", icon: "shapeUnderlined" },
    { shape: "rect", name: "Box", icon: "rect" },
    { shape: "rounded", name: "Rounded box", icon: "roundrect" },
    { shape: "circle", name: "Circle", icon: "circle" },
    { shape: "hexagon", name: "Hexagon", icon: "shapeHexagon" },
    { shape: "cloud", name: "Cloud", icon: "cloud" },
    { shape: "bang", name: "Bang", icon: "shapeBang" },
  ];
  let barW = $state(0);
  let barH = $state(0);
  const bar = $derived(shown && onScreen(shown.box, area) ? barPlace(shown.box, { w: barW, h: barH }, area, BANDS) : null);

  function pickShape(shape: MindmapShape): void {
    if (naming?.added) {
      // Part of adding the node, whose name goes on being written.
      show(naming.edit, setShape(source, selected, shape).source);
      return;
    }
    finishName(true);
    act(setShape(source, selected, shape));
  }

  /** After the last edit is recorded, so that the source editor starts from it. */
  function toSource(): void {
    finishName(true);
    void enqueue(onsource);
  }

  // Keeps the focus where it is, so that a click on the bar does not confirm a name.
  const keepFocus = (e: MouseEvent) => e.preventDefault();

  // --- the field and the button at the selected node ----------------------------------------------

  let lastBox: Rect = { x: 0, y: 0, w: 80, h: 28 };
  /** Where the field is: over the node, and where it was until a new node is drawn. */
  const fieldBox = $derived((lastBox = boxes[selected] ?? lastBox));
  const onLeft = $derived((boxes[selected]?.x ?? 0) < (boxes[0]?.x ?? 0));

  const HINTS: [string, string][] = [["Tab", "sub-node"], ["Enter", "sibling"], ["F2", "or type to name"], ["Del", "remove"], ["Drag", "onto a node to move"], [keyLabel("Alt+↑↓"), "order"], ["Esc", "done"]];
  const NAME_HINTS: [string, string][] = [["Enter", "done"], ["Tab", "done, and a sub-node"], ["Esc", "take back"]];

  // --- opening, following the board, closing -------------------------------------------------------

  onMount(() => {
    const stop = followDrawn(engine, follow);
    selected = (start && nodeAt(start)) ?? 0;
    layer?.focus();
    // A click on the board or a button takes the focus; it comes back while this is open.
    const refocus = () => {
      const now = document.activeElement;
      if (now === document.body || (now instanceof HTMLButtonElement && !now.closest("dialog"))) layer?.focus();
    };
    const spaceUp = (e: Event) => {
      if (!(e instanceof KeyboardEvent) || e.key === " ") spaceDown = false;
    };
    window.addEventListener("click", refocus);
    window.addEventListener("keyup", spaceUp);
    window.addEventListener("blur", spaceUp);
    return () => {
      stop();
      window.removeEventListener("click", refocus);
      window.removeEventListener("keyup", spaceUp);
      window.removeEventListener("blur", spaceUp);
    };
  });
  onDestroy(() => finishName(true));

  /** The selected node in `next`: the same one, the one at its place when only names changed, or
   * its nearest parent that is still there. */
  function again(next: MindmapNode[]): number {
    if (next.length === nodes.length && !next.some((n) => n.id === nodes[selected].id)) return selected;
    for (let i = selected; i > 0; i = nodes[i].parent) {
      const at = next.findIndex((n) => n.id === nodes[i].id);
      if (at >= 0) return at;
    }
    return 0;
  }

  $effect(() => {
    const now = es.diagram;
    if (now?.id !== id || es.selection.locked || !isMindmap(now.source)) {
      onclose();
      return;
    }
    // Undo, the inspector or someone else changed the source.
    if (open > 0 || naming || now.source === source) return;
    const next = mindmapNodes(now.source);
    if (next.length === 0) return;
    selected = again(next);
    source = now.source;
    drag = null;
  });
</script>

<!-- The nodes stand below the page's controls; everything beside them stays the board's. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div class="mindmap" class:through={spaceDown} class:naming role="application" aria-label="Mind map editor" tabindex="0" bind:this={layer} onkeydown={onKey} onwheel={onWheel}>
  {#each boxes as box, i (i)}
    {#if box}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="node"
        class:selected={i === selected}
        class:target={drag?.target === i}
        class:dragged={drag?.moved && i >= drag.from && i < nodes[drag.from].end}
        data-label={nodes[i].label}
        style:left="{box.x}px"
        style:top="{box.y}px"
        style:width="{box.w}px"
        style:height="{box.h}px"
        onpointerdown={(e) => onDown(e, i)}
        onpointermove={onMove}
        onpointerup={onUp}
        onpointercancel={() => (drag = null)}
        ondblclick={() => startRename(nodes[selected].label)}
        oncontextmenu={(e) => e.preventDefault()}
      ></div>
    {/if}
  {/each}

  <input
    class="field"
    class:open={naming}
    aria-label="Node name"
    placeholder="New idea"
    autocomplete="off"
    tabindex="-1"
    bind:this={field}
    style:left="{fieldBox.x + fieldBox.w / 2}px"
    style:top="{fieldBox.y}px"
    style:min-width="{Math.max(fieldBox.w, 90 * zoom)}px"
    style:width="{(text.length + 3) * 0.62}em"
    style:height="{fieldBox.h}px"
    style:font-size="{16 * zoom}px"
    oninput={onInput}
    onkeydown={onFieldKey}
    onblur={() => {
      // Not when the whole window loses the focus.
      if (document.activeElement !== field) finishName(true);
    }}
  />

  {#if !naming && !drag?.moved && boxes[selected]}
    {@const box = boxes[selected]!}
    <button
      type="button"
      class="plus"
      use:tooltip={{ label: "Add a sub-node", key: "Tab" }}
      aria-label="Add a sub-node"
      style:left="{onLeft ? box.x - 14 : box.x + box.w + 14}px"
      style:top="{box.y + box.h / 2}px"
      onmousedown={keepFocus}
      onclick={() => add(addChild)}><Icon name="plus" size={12} /></button
    >
  {/if}

  {#if drag?.moved}
    <div class="ghost" style:left="{drag.x + 12}px" style:top="{drag.y + 8}px">{nodes[drag.from].label}</div>
  {/if}
</div>

{#if bar && !drag?.moved && !panning}
  <div class="bar ui-panel" role="toolbar" aria-label="Quick bar" style:left="{bar.x}px" style:top="{bar.y}px" bind:offsetWidth={barW} bind:offsetHeight={barH}>
    {#each SHAPES as s (s.shape)}
      <button type="button" class="ui-icon-btn ui-small shape" use:tooltip={{ label: s.name }} aria-label={s.name} aria-pressed={nodes[selected]?.shape === s.shape} onmousedown={keepFocus} onclick={() => pickShape(s.shape)}>
        <Icon name={s.icon} size={15} />
      </button>
    {/each}
    <span class="ui-divider"></span>
    <button type="button" class="ui-text-btn" use:tooltip={{ label: "Edit source", detail: "Opens the Mermaid editor" }} onmousedown={keepFocus} onclick={toSource}><Icon name="code" size={14} />Edit source</button>
    <button type="button" class="ui-text-btn" use:tooltip={{ label: "Done", key: "Esc" }} onmousedown={keepFocus} onclick={onclose}><Icon name="check" size={14} />Done</button>
  </div>
{/if}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="hints ui-panel" role="note" aria-label="Mind map keys" onmousedown={keepFocus}>
  {#each naming ? NAME_HINTS : HINTS as [key, does] (key)}
    <span><kbd>{key}</kbd> {does}</span>
  {/each}
</div>

<style>
  .mindmap {
    position: absolute;
    inset: 0;
    overflow: hidden;
    outline: none;
    /* Only the nodes and what stands at them take the pointer; the board gets everything else. */
    pointer-events: none;
  }

  .node {
    position: absolute;
    border-radius: var(--ui-radius);
    pointer-events: auto;
    cursor: pointer;
    touch-action: none;
  }

  .through .node {
    pointer-events: none;
  }

  .node:hover {
    box-shadow: 0 0 0 1.5px var(--ui-accent-soft);
  }

  .node.selected {
    box-shadow: 0 0 0 2.5px var(--ui-accent);
  }

  /* The field has a frame of its own. */
  .naming .node.selected {
    box-shadow: none;
  }

  .node.dragged {
    background: rgba(255, 255, 255, 0.6);
  }

  .node.target {
    background: rgba(13, 111, 224, 0.2);
    box-shadow: 0 0 0 3px var(--ui-accent);
  }

  .field {
    position: absolute;
    box-sizing: border-box;
    transform: translateX(-50%);
    padding: 0 6px;
    border: 2px solid var(--ui-accent);
    border-radius: var(--ui-radius);
    background: var(--ui-surface);
    color: var(--ui-text);
    font-family: inherit;
    text-align: center;
    outline: none;
    opacity: 0;
  }

  .field.open {
    opacity: 1;
    pointer-events: auto;
  }

  .plus {
    position: absolute;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
    transform: translate(-50%, -50%);
    border: 0;
    border-radius: 50%;
    background: var(--ui-accent);
    color: var(--ui-on-color);
    pointer-events: auto;
    cursor: pointer;
  }

  .ghost {
    position: absolute;
    padding: 4px 8px;
    border-radius: var(--ui-radius);
    background: var(--ui-accent);
    color: var(--ui-on-color);
    font: var(--ui-font);
    white-space: nowrap;
  }

  .bar {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px 4px;
    white-space: nowrap;
  }

  .shape[aria-pressed="true"] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  /* Above the controls at the bottom left, so that it covers none of them in a narrow window. */
  .hints {
    position: absolute;
    left: 50%;
    bottom: 60px;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 14px;
    width: max-content;
    max-width: calc(100% - 24px);
    padding: 7px 12px;
    transform: translateX(-50%);
  }

  kbd {
    padding: 1px 4px;
    border: 1px solid var(--ui-line);
    border-radius: 4px;
    background: var(--ui-field);
    color: var(--ui-text-2);
    font: inherit;
    font-size: var(--ui-small);
  }
</style>
