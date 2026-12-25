<script lang="ts">
  // The mind map editor on the board (mindmap-editor spec): Mermaid draws the map, and this lays
  // an area over each node of the drawing and turns every action into a small edit of the source
  // (ADR-6HX1JT4X). While it is open it has the quick bar's place with the shapes of the
  // selected node, and shows its keys at the bottom. App.svelte loads this file, and Mermaid's
  // parser with it, only for a mind map.
  import { onDestroy, onMount, untrack } from "svelte";
  import { isMindmap, keyOf, type Engine, type EngineState, type KeysAt } from "../engine";
  import { addChild, addSibling, mindmapNodes, moveUnder, remove, rename, reorder, setShape, type Edit, type MindmapNode, type MindmapShape } from "../engine/mindmap";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { DiagramEdit, enqueue, noRoom, sourceOf } from "./diagramEdit";
  import { drawnNodes } from "./drawnNodes";
  import KeyLine from "./KeyLine.svelte";
  import { bands, overviewMap, searchPanel, takesPlace } from "./overBoard.svelte";
  import { KEYS } from "./keys";
  import { barPlace, followDrawn, onScreen, sameRect, type Point, type Rect, type Size } from "./placement";

  let {
    engine,
    state: es,
    id,
    board,
    area,
    start,
    onclose,
    onsource,
    onsay,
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
    /** Tells the user something. */
    onsay: (message: string) => void;
  } = $props();

  /** The source as edited; the board follows as soon as Mermaid has drawn it. */
  let source = $state(untrack(() => sourceOf(engine, id)));
  let selected = $state(0);
  /** The name being written: its edit, what comes back when it is left empty, and whether the old name was opened. */
  let naming: { edit: DiagramEdit; before: string; back: number; added: boolean; opened: boolean } | null = $state.raw(null);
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

  /** Why the last change was not made: the source would be too long. */
  let refused: string | null = null;

  /** Whether a source fits into the diagram; says so when it does not. */
  function fits(next: string): boolean {
    refused = noRoom(next);
    if (refused) onsay(refused);
    return !refused;
  }

  function show(edit: DiagramEdit, next: string): void {
    if (!fits(next)) return;
    source = next;
    edit.show(() => next);
  }

  /** One action as one step in the history. */
  function act(next: Edit): void {
    if (next.source === source || !fits(next.source)) return;
    const edit = new DiagramEdit(engine, id, onsay);
    show(edit, next.source);
    track(edit.end());
    selected = next.select;
  }

  /** Undo or redo: after what is still being drawn, and with the name being written confirmed. */
  export function history(step: () => void): void {
    finishName();
    track(enqueue(step));
  }

  // --- names --------------------------------------------------------------------------------------

  function startName(edit: DiagramEdit, value: string, before: string, back: number, added: boolean): void {
    refused = null;
    naming = { edit, before, back, added, opened: value !== "" };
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
    if (!fits(next.source)) return;
    const edit = new DiagramEdit(engine, id, onsay);
    show(edit, next.source);
    selected = next.select;
    startName(edit, "", before, back, true);
  }

  const startRename = (value: string) => startName(new DiagramEdit(engine, id, onsay), value, source, selected, false);

  function onInput(): void {
    if (!naming) return;
    text = field!.value;
    // An emptied name keeps its place until the field is left.
    // From the opened name, so that a line break comes back with the blank that was deleted by mistake.
    show(naming.edit, rename(naming.opened ? naming.before : source, selected, text));
  }

  /** Takes the name as it is; an empty one brings back what was there. */
  function finishName(): void {
    if (!naming) return;
    const { edit, before, back } = naming;
    naming = null;
    // The end of the name is not in the map.
    if (refused && text.trim()) onsay(refused);
    refused = null;
    if (!text.trim()) {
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
      finishName();
      layer?.focus();
      if (goOn) add(addChild);
    }
  }

  // --- keys on a selected node -------------------------------------------------------------------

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

  type MapKey = KeysAt<"mindmap">;
  const commands: Record<MapKey, () => void> = {
    subNode: () => add(addChild),
    sibling: () => add(addSibling),
    nameNode: () => startRename(nodes[selected].label),
    removeNode: () => act(remove(source, selected)),
    nodeLeft: () => (selected = neighbour([-1, 0])),
    nodeRight: () => (selected = neighbour([1, 0])),
    nodeAbove: () => (selected = neighbour([0, -1])),
    nodeBelow: () => (selected = neighbour([0, 1])),
    nodeEarlier: () => act(reorder(source, selected, -1)),
    nodeLater: () => act(reorder(source, selected, 1)),
    mapDone: () => {
      if (drag) drag = null;
      else onclose();
    },
    mapUndo: () => history(() => engine.undo()),
    mapRedo: () => history(() => engine.redo()),
  };

  function onKey(e: KeyboardEvent): void {
    if (e.key === " ") spaceDown = true;
    const id = keyOf(e, "mindmap") as MapKey | null;
    if (id === "mapUndo" || id === "mapRedo") {
      e.preventDefault();
      e.stopPropagation();
      commands[id]();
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
    // A modifier makes no difference to a key that has no command with it, or Alt and an arrow would leave the page.
    const pressed = (altKey: boolean) => keyOf({ key: e.key, ctrlKey: false, metaKey: false, altKey, shiftKey: false }, "mindmap") as MapKey | null;
    const command = pressed(e.altKey) ?? pressed(false);
    if (!command) return;
    e.preventDefault();
    if (!heldDown(e)) commands[command]();
  }

  // --- the pointer ---------------------------------------------------------------------------------

  /** Whether the last press on a node was a finger's; a double click does not say what made it. */
  let byFinger = false;

  function onDown(e: PointerEvent, i: number): void {
    e.preventDefault();
    byFinger = e.pointerType === "touch";
    if (e.button === 1 || byFinger) {
      // The middle button and fingers move the view, also from a node.
      [...board.querySelectorAll("canvas")].at(-1)?.dispatchEvent(new PointerEvent(e.type, e));
      return;
    }
    if (e.button !== 0) return;
    finishName();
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

  const SHAPES: Choice<MindmapShape>[] = [
    { value: "default", name: "Underlined", icon: "shapeUnderlined" },
    { value: "rect", name: "Box", icon: "rect" },
    { value: "rounded", name: "Rounded box", icon: "roundrect" },
    { value: "circle", name: "Circle", icon: "circle" },
    { value: "hexagon", name: "Hexagon", icon: "shapeHexagon" },
    { value: "cloud", name: "Cloud", icon: "cloud" },
    { value: "bang", name: "Bang", icon: "shapeBang" },
  ];
  let barW = $state(0);
  let barH = $state(0);
  const bar = $derived(shown && onScreen(shown.box, area) ? barPlace(shown.box, { w: barW, h: barH }, area, bands, undefined, overviewMap.at, searchPanel.at) : null);
  const barShown = $derived.by(() => bar !== null && !drag?.moved && !panning);
  takesPlace(() => (bar && barShown ? { x: bar.x, y: bar.y, w: barW, h: barH } : null));

  function pickShape(shape: MindmapShape): void {
    if (naming?.added) {
      // Part of adding the node, whose name goes on being written.
      show(naming.edit, setShape(source, selected, shape).source);
      return;
    }
    finishName();
    act(setShape(source, selected, shape));
  }

  /** After the last edit is recorded, so that the source editor starts from it. */
  function toSource(): void {
    finishName();
    void enqueue(onsource);
  }


  // --- the field and the button at the selected node ----------------------------------------------

  let lastBox: Rect = { x: 0, y: 0, w: 80, h: 28 };
  /** Where the field is: over the node, and where it was until a new node is drawn. */
  const fieldBox = $derived((lastBox = boxes[selected] ?? lastBox));
  const onLeft = $derived((boxes[selected]?.x ?? 0) < (boxes[0]?.x ?? 0));

  type Hint = { keys: string[]; does: string };
  const HINTS: Hint[] = [{ keys: [KEYS.subNode], does: "sub-node" }, { keys: [KEYS.sibling], does: "sibling" }, { keys: [KEYS.nameNode], does: "or type to name" }, { keys: [KEYS.removeNode], does: "remove" }, { keys: ["Drag"], does: "onto a node to move" }, { keys: [`${KEYS.nodeEarlier}↓`], does: "order" }, { keys: [KEYS.mapDone], does: "done" }];
  const NAME_HINTS: Hint[] = [{ keys: ["Enter", "Esc"], does: "done" }, { keys: ["Tab"], does: "done, and a sub-node" }];
  /** While a node is dragged. */
  const DRAG_HINTS: Hint[] = [{ keys: ["Esc"], does: "leave the node where it is" }];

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
  onDestroy(() => finishName());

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
<div class={["mindmap", { through: spaceDown, naming }]} role="application" aria-label="Mind map editor" tabindex="0" bind:this={layer} onkeydown={onKey} onwheel={onWheel}>
  {#each boxes as box, i (i)}
    {#if box}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class={["node", { selected: i === selected, target: drag?.target === i, dragged: drag?.moved && i >= drag.from && i < nodes[drag.from].end }]}
        data-label={nodes[i].label}
        style:left="{box.x}px"
        style:top="{box.y}px"
        style:width="{box.w}px"
        style:height="{box.h}px"
        onpointerdown={(e) => onDown(e, i)}
        onpointermove={onMove}
        onpointerup={onUp}
        onpointercancel={() => (drag = null)}
        ondblclick={() => {
          if (!byFinger) startRename(nodes[selected].label);
        }}
        oncontextmenu={(e) => e.preventDefault()}
      ></div>
    {/if}
  {/each}

  <input
    class={["field", { open: naming }]}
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
      if (document.activeElement !== field) finishName();
    }}
  />

  {#if !naming && !drag?.moved && boxes[selected]}
    {const box = $derived(boxes[selected]!)}
    <span class="at-node" style:left="{onLeft ? box.x - 14 : box.x + box.w + 14}px" style:top="{box.y + box.h / 2}px">
      <Button class="plus" tip={{ label: "Add a sub-node", key: KEYS.subNode }} icon="plus" iconSize={12} onclick={() => add(addChild)} />
    </span>
  {/if}

  {#if drag?.moved}
    <div class="ghost" style:left="{drag.x + 12}px" style:top="{drag.y + 8}px">{nodes[drag.from].label}</div>
  {/if}
</div>

{#if bar && barShown}
  <div class="bar ui-panel" role="toolbar" aria-label="Quick bar" style:left="{bar.x}px" style:top="{bar.y}px" bind:offsetWidth={barW} bind:offsetHeight={barH}>
    <ChoiceRow look="loose" buttonClass="ui-icon-btn ui-small shape" iconSize={15} items={SHAPES} selected={nodes[selected]?.shape ?? null} onpick={pickShape} />
    <span class="ui-divider"></span>
    <Button class="ui-text-btn" tip={{ label: "Edit source", detail: "Opens the Mermaid editor" }} icon="code" iconSize={14} text="Edit source" onclick={toSource} />
    <Button class="ui-text-btn" tip={{ label: "Done", key: KEYS.mapDone }} icon="check" iconSize={14} text="Done" onclick={onclose} />
  </div>
{/if}

<KeyLine label="Mind map keys" hints={drag?.moved ? DRAG_HINTS : naming ? NAME_HINTS : HINTS} {area} solid />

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

  /* A point at the side of a node, with the button's middle on it. */
  .at-node {
    position: absolute;
    transform: translate(-50%, -50%);
  }

  .at-node :global(.plus) {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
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

  .bar :global(.shape[aria-pressed="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }
</style>
