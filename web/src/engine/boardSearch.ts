// The search that is open on the board (board-search spec): what is looked for, which hit is the present one, their marks on
// the live layer, and how the view goes to them. All of it is this page's own: nothing of it is saved, sent or
// exported. What is found is in search.ts.
import type { Board } from "./board";
import { around, boxOf, corners, type Box } from "./box";
import { isFrame, untitledFrames } from "./frames";
import { titleBox } from "./objects/frame";
import { boxAround, hitsIn, lookedThrough, piecesOf, wanted, wordsIn, type Hit } from "./search";
import type { Measure } from "./text";
import { bounds, ownBox } from "./transform";
import { angleOf, middleOf, turnedPart, turnedPoints } from "./turn";
import type { BoardObject, Turned, View } from "./types";

export interface SearchState {
  /** What is looked for, as typed. */
  text: string;
  /** The hits in reading order, and which of them is the present one; -1 without any. */
  hits: readonly Hit[];
  at: number;
}

/** What the controls cover of the board, in screen pixels: the bands at the top and bottom, the panel of the search, and
 * the overview map while it shows. */
export interface Covered {
  top: number;
  bottom: number;
  panel: Box;
  map: Box | null;
}

export interface BoardSearch {
  /** Opens the search, with nothing to look for yet. It does not open while the board is only looked at. */
  begin(): void;
  /** Looks for `text`, and goes to a hit: the present one while it still is one, else the first in sight, else the first. */
  find(text: string): void;
  /** Goes to the next hit, or with -1 to the one before, round at the end. */
  step(by: 1 | -1): void;
  /** Closes the search with the present hit selected; false while it is not open. */
  end(): boolean;
  state(): SearchState | null;
  /** Where the words that are looked for stand in the present hit, on the board, each box at the angle of the object;
   * none where the board does not show them. */
  words(): (Box & Turned)[];
  /** Says what covers the board, which a hit or the target of a link is not in sight under. */
  setCovered(covered: Covered): void;
  /** Calls `listener` with every new state, null once the search is closed. Returns a function to stop. */
  onChange(listener: (state: SearchState | null) => void): () => void;
}

export interface SearchContext {
  readonly board: Board;
  measure: Measure;
  view(): View;
  readonly size: { readonly width: number; readonly height: number };
  /** Moves the view because the user went to a hit or followed a link, also to where it is already: that ends following somebody. */
  goTo(view: View): void;
  /** How large the letters of the diagram `o` are on the board, or null before it is drawn. */
  diagramText(o: BoardObject): number | null;
  /** The marks changed. */
  liveChanged(): void;
  select(ids: string[]): void;
  viewOnly(): boolean;
}

/** What the engine does with the search besides. */
export interface OpenSearch extends BoardSearch {
  /** The objects changed, by whomever: the hits follow, and the view stays. */
  boardChanged(): void;
  /** Shows the object `id` as going to a hit does, whether the search is open or not. */
  showObject(id: string): void;
  /** Closes the search and selects nothing. */
  close(): void;
  /** Draws the marks on a context that maps canvas units. */
  draw(ctx: CanvasRenderingContext2D): void;
}

const MARK = { color: "#f08c00", quiet: "#f08c0099", words: "#ff922b66" };
/** Between an object and its mark, and what a hit keeps to the edges and the controls to be in sight, in screen pixels. */
const MARK_GAP = 6;
const ROOM = 12;
/** Letters smaller than this on the screen cannot be read; then the view zooms in until they are as large as `READ_AT`, in screen pixels. */
const READABLE = 8;
const READ_AT = 13;

const touch = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** The upright box around `box`, which can be at an angle. */
const uprightAround = (box: Box & Turned): Box => (angleOf(box) ? boxOf(turnedPoints(corners(box), middleOf(box), angleOf(box))) : box);
const same = (a: Hit, b: Hit): boolean => a.id === b.id && a.place === b.place;

export function createSearch(ctx: SearchContext): OpenSearch {
  const { board, measure, size } = ctx;
  const listeners = new Set<(state: SearchState | null) => void>();
  let state: SearchState | null = null;
  let covered: Covered = { top: 0, bottom: 0, panel: { x: 0, y: 0, w: 0, h: 0 }, map: null };

  function show(next: SearchState | null): void {
    state = next;
    ctx.liveChanged();
    for (const listener of listeners) listener(state);
  }

  /** The frames whose titles are not drawn. */
  let untitled: ReadonlySet<string> = new Set();
  const objectOf = (id: string) => board.objects.find((o) => o.id === id);

  /** The laid out text of `hit`, as it is before the object turns. */
  const pieces = (o: BoardObject, hit: Hit, zoom: number) => (untitled.has(o.id) ? [] : piecesOf(o, hit.place, measure, 1 / zoom));

  /** What is marked for `hit`: the object, a frame with its tab; of a connector, which can reach over the whole board, the text. */
  function markedBox(o: BoardObject, hit: Hit, zoom: number): Box {
    const whole = bounds(o, measure);
    if (o.type === "connector") return boxAround(pieces(o, hit, zoom)) ?? whole;
    const tab = isFrame(o) && !untitled.has(o.id) ? titleBox(o, measure, zoom) : null;
    return tab ? boxAround([whole, tab])! : whole;
  }

  /** `box`, a part of `o` before that turns, where it is on the board. */
  const onBoard = (box: Box, o: BoardObject) => turnedPart(box, { ...ownBox(o, measure), angle: angleOf(o) } as Box & Turned);

  const onScreen = ({ x, y, w, h }: Box, view: View): Box => ({ x: (x - view.x) * view.zoom, y: (y - view.y) * view.zoom, w: w * view.zoom, h: h * view.zoom });

  /** Whether all of `box` can be seen in `view`, on the board and beside the controls. */
  function inSight(box: Box, view: View): boolean {
    const { x, y, w, h } = onScreen(box, view);
    if (x < ROOM || y < covered.top || x + w > size.width - ROOM || y + h > size.height - covered.bottom) return false;
    return ![covered.panel, covered.map].some((c) => c && touch({ x, y, w, h }, c));
  }

  /** Shows `hit`: the view stays while all of it is in sight and its text can be read. What is larger than the window shows its
   * text, and a text that is larger the words that were found, `looked` as `wanted` makes it. */
  function goTo(hit: Hit, looked = wanted(state?.text ?? "")): void {
    const o = objectOf(hit.id);
    if (!o) return;
    const view = ctx.view();
    const letters = o.type === "mermaid" ? ctx.diagramText(o) : (pieces(o, hit, view.zoom)[0]?.size ?? null);
    const zoom = letters !== null && letters * view.zoom < READABLE ? Math.max(view.zoom, Math.min(1, READ_AT / letters)) : view.zoom;
    const text = pieces(o, hit, zoom);
    const words = wordsIn(text, looked, measure);
    const parts = [markedBox(o, hit, zoom), ...[boxAround(text), words[0]].filter((box) => box != null).map((box) => uprightAround(onBoard(box, o)))];
    // Below the panel, so that it covers nothing wherever the hit then is.
    const top = Math.max(covered.top, covered.panel.y + covered.panel.h) + ROOM;
    const [w, h] = [(size.width - 2 * ROOM) / zoom, (size.height - covered.bottom - ROOM - top) / zoom];
    const part = parts.find((box) => box.w <= w && box.h <= h) ?? parts[parts.length - 1];
    if (zoom === view.zoom && inSight(part, view)) return ctx.goTo(view);
    // The start of what does not fit even so.
    const x = part.w <= w ? part.x + part.w / 2 - size.width / 2 / zoom : part.x - ROOM / zoom;
    const y = part.h <= h ? part.y + part.h / 2 - top / zoom - h / 2 : part.y - top / zoom;
    ctx.goTo({ x, y, zoom });
  }

  /** The hits for `text` now, and the present one: that of `before` if it is still there, else the one now at its place. */
  function found(text: string, before: SearchState): SearchState {
    untitled = untitledFrames(board.objects);
    const hits = hitsIn(board.objects, wanted(text), measure);
    const present = before.hits[before.at];
    const at = present ? hits.findIndex((hit) => same(hit, present)) : -1;
    return { text, hits, at: at >= 0 ? at : Math.min(Math.max(0, before.at), hits.length - 1) };
  }

  function words(): (Box & Turned)[] {
    const hit = state?.hits[state.at];
    const o = hit && objectOf(hit.id);
    return o ? wordsIn(pieces(o, hit, ctx.view().zoom), wanted(state!.text), measure).map((box) => onBoard(box, o)) : [];
  }

  function close(): void {
    if (state) show(null);
  }

  return {
    begin() {
      if (state || ctx.viewOnly()) return;
      // Reading all texts takes the longest the first time, so it is done before the first letter.
      for (const o of board.objects) lookedThrough(o);
      show({ text: "", hits: [], at: -1 });
    },
    find(text) {
      if (!state) return;
      const before = state.hits[state.at];
      const next = found(text, state);
      if (!before || !next.hits.some((hit) => same(hit, before))) {
        const view = ctx.view();
        const objects = new Map(board.objects.map((o) => [o.id, o]));
        const seen = next.hits.findIndex((hit) => inSight(markedBox(objects.get(hit.id)!, hit, view.zoom), view));
        next.at = next.hits.length ? Math.max(0, seen) : -1;
      }
      show(next);
      if (next.at >= 0) goTo(next.hits[next.at]);
    },
    step(by) {
      if (!state?.hits.length) return;
      const { hits } = state;
      const at = (state.at + by + hits.length) % hits.length;
      show({ ...state, at });
      goTo(hits[at]);
    },
    end() {
      if (!state) return false;
      const hit = state.hits[state.at];
      close();
      if (hit) ctx.select([hit.id]);
      return true;
    },
    close,
    showObject(id) {
      const o = objectOf(id);
      if (!o) return;
      untitled = untitledFrames(board.objects);
      goTo({ id, place: lookedThrough(o).find(({ text }) => text)?.place ?? "text" }, "");
    },
    boardChanged() {
      if (state) show(found(state.text, state));
    },
    state: () => state,
    words,
    setCovered(next) {
      covered = next;
    },
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    draw(canvas) {
      if (!state?.hits.length) return;
      const view = ctx.view();
      const pixel = 1 / view.zoom;
      const window = { x: view.x, y: view.y, w: size.width * pixel, h: size.height * pixel };
      const objects = new Map(board.objects.map((o) => [o.id, o]));
      canvas.save();
      /** Goes on with `draw` where `place` is upright. */
      const turned = (place: Box & Turned, draw: () => void): void => {
        const { x, y } = middleOf(place);
        canvas.save();
        canvas.translate(x, y);
        canvas.rotate((angleOf(place) * Math.PI) / 180);
        canvas.translate(-x, -y);
        draw();
        canvas.restore();
      };
      const mark = (hit: Hit, present: boolean): void => {
        const o = objects.get(hit.id);
        if (!o) return;
        const gap = MARK_GAP * pixel;
        // Round an object at an angle as the selection border is.
        const place = angleOf(o) ? onBoard(ownBox(o, measure), o) : markedBox(o, hit, view.zoom);
        const box = around(place, gap);
        if (!touch(uprightAround({ ...place, ...box }), window)) return;
        turned(place, () => {
          canvas.beginPath();
          canvas.roundRect(box.x, box.y, box.w, box.h, gap);
          canvas.lineWidth = (present ? 3.5 : 1.5) * pixel;
          canvas.strokeStyle = present ? MARK.color : MARK.quiet;
          canvas.stroke();
        });
      };
      state.hits.forEach((hit, i) => {
        if (i !== state!.at) mark(hit, false);
      });
      mark(state.hits[state.at], true);
      canvas.fillStyle = MARK.words;
      for (const word of words()) turned(word, () => canvas.fillRect(word.x, word.y, word.w, word.h));
      canvas.restore();
    },
  };
}
