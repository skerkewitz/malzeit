// The rows of the hierarchy panel (hierarchy spec): which ones the tree of the board gives with what is unfolded, and which of them
// stay at the top of the list while it is scrolled.
import type { TreeNode } from "../engine";

/** The height of a row, in pixels. */
export const ROW = 38;
/** More loose objects than this in a run beside frames are one row that unfolds: frames that nobody has ordered lie below them all, so
 * they would be far down the list (hierarchy spec, "Loose objects beside frames"). */
const MANY = 8;

/** A node of the tree, or a run of loose objects that shows as one row. */
export interface Row {
  key: string;
  depth: number;
  /** The frame or group it is in, null for the board. */
  parent: TreeNode | null;
  /** None for a run. */
  node: TreeNode | null;
  run: TreeNode[];
  open: boolean;
}

/** The key of the run that `node`, one of `list`, would be in: it stays the same while things come and go beside the same frame. */
export function runKey(list: readonly TreeNode[], node: TreeNode, parent: TreeNode | null): string {
  return `run in ${parent?.id} before ${list.slice(list.indexOf(node)).find((n) => n.kind === "frame")?.id}`;
}

/** The rows of `tree` with those unfolded whose keys are in `open`. */
export function rowsOf(tree: readonly TreeNode[], open: ReadonlySet<string>): Row[] {
  const out: Row[] = [];
  const one = (node: TreeNode, parent: TreeNode | null, depth: number) => {
    const isOpen = open.has(node.id) && node.children.length > 0;
    out.push({ key: node.id, depth, parent, node, run: [], open: isOpen });
    if (isOpen) all(node.children, node, depth + 1);
  };
  const all = (list: readonly TreeNode[], parent: TreeNode | null, depth: number) => {
    const hasFrames = list.some((n) => n.kind === "frame");
    for (let i = 0; i < list.length; ) {
      let end = i;
      while (end < list.length && list[end].kind !== "frame") end++;
      const run = list.slice(i, end);
      if (hasFrames && run.length > MANY) {
        const key = runKey(list, run[0], parent);
        out.push({ key, depth, parent, node: null, run, open: open.has(key) });
        if (open.has(key)) for (const n of run) one(n, parent, depth + 1);
      } else for (const n of run) one(n, parent, depth);
      if (end < list.length) one(list[end], parent, depth);
      i = end + 1;
    }
  };
  all(tree, null, 0);
  return out;
}

/** The nodes from the top of `tree` down to the one with the id `id`, or null. */
export function wayTo(tree: readonly TreeNode[], id: string): TreeNode[] | null {
  for (const n of tree) {
    if (n.id === id) return [n];
    const rest = wayTo(n.children, id);
    if (rest) return [n, ...rest];
  }
  return null;
}

/** A row that stays at the top, `top` pixels from there. */
export interface Pinned {
  row: Row;
  index: number;
  top: number;
}

/** The unfolded rows around the first ones in sight that are scrolled away themselves, one for each level and up to half of
 * `height`; the next row of its level pushes the last one out. */
export function pinnedRows(rows: readonly Row[], scrolled: number, height: number): Pinned[] {
  const out: Pinned[] = [];
  for (let level = 0; (level + 1) * ROW < height / 2; level++) {
    const y = scrolled + level * ROW;
    let index = Math.floor(y / ROW);
    if (!rows[index] || rows[index].depth < level) break;
    while (rows[index].depth > level) index--;
    if (!rows[index].open || index * ROW >= y) break;
    let end = index + 1;
    while (end < rows.length && rows[end].depth > level) end++;
    const top = Math.min(level * ROW, (end - 1) * ROW - scrolled);
    out.push({ row: rows[index], index, top });
    if (top < level * ROW) break;
  }
  return out;
}
