// The tooltip of every control: its name, its key in a badge and, where it matters, its setting
// in a second line (page-layout spec, "Tooltips"). `use:tooltip={{ label, key, detail }}` on the
// control; there is one tooltip on the page, which shows for the control under the pointer or
// with the keyboard focus. It is a manual popover, so it also shows over an open dialog.
import type { Action } from "svelte/action";
import { tipPlace } from "./placement";

export interface Tip {
  /** What the control does. */
  label: string;
  /** Its key, as the menus write it (keys.ts). */
  key?: string | undefined;
  /** A second, smaller line: the current setting, or what the name leaves open. */
  detail?: string | undefined;
}

/** Milliseconds the pointer rests on a control before its tooltip shows. */
const DELAY = 400;
/** For this long after a tooltip went, the next control's shows at once. */
const WARM = 300;

const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta", "Tab"]);

let box: HTMLElement | undefined;
let current: HTMLElement | null = null;
let timer = 0;
let shown = false;
let goneAt = -Infinity;
/** A button of the pointer is down: focus that comes with it is not the keyboard's. */
let pressing = false;

function line(tag: string, name: string, text: string | undefined, id?: string): HTMLElement[] {
  if (!text) return [];
  const element = document.createElement(tag);
  element.className = name;
  element.textContent = text;
  if (id) element.id = id;
  return [element];
}

/** Writes `tip` and ties its key and detail to `node`, whose name the reader has already. */
function fill(node: HTMLElement, tip: Tip): void {
  const text = document.createElement("span");
  text.append(...line("span", "ui-tooltip-name", tip.label), ...line("kbd", "ui-tooltip-key", tip.key, "tooltip-key"));
  const arrow = document.createElement("span");
  arrow.className = "ui-tooltip-arrow";
  box!.replaceChildren(text, ...line("span", "ui-tooltip-detail", tip.detail, "tooltip-detail"), arrow);
  const ids = [tip.key && "tooltip-key", tip.detail && "tooltip-detail"].filter(Boolean).join(" ");
  if (ids) node.setAttribute("aria-describedby", ids);
  else node.removeAttribute("aria-describedby");
}

function show(node: HTMLElement): void {
  if (current !== node || !box || !node.isConnected) return;
  box.showPopover();
  shown = true;
  place(node);
}

function place(node: HTMLElement): void {
  if (!box) return;
  const r = node.getBoundingClientRect();
  const at = tipPlace({ x: r.left, y: r.top, w: r.width, h: r.height }, { w: box.offsetWidth, h: box.offsetHeight }, { w: innerWidth, h: innerHeight });
  box.classList.toggle("ui-tooltip-below", at.below);
  box.style.left = `${at.x}px`;
  box.style.top = `${at.y}px`;
  box.style.setProperty("--tip-arrow", `${at.arrow}px`);
}

function hide(): void {
  clearTimeout(timer);
  current?.removeAttribute("aria-describedby");
  current = null;
  if (!shown) return;
  shown = false;
  goneAt = performance.now();
  box?.hidePopover();
}

function start(node: HTMLElement, tip: Tip): void {
  hide();
  if (!box) make();
  current = node;
  fill(node, tip);
  if (performance.now() - goneAt < WARM) show(node);
  else timer = window.setTimeout(() => show(node), DELAY);
}

/** Makes the tooltip and listens for what ends it anywhere on the page. Nothing is kept from
 * the controls or the board: Escape still does what it does without a tooltip. */
function make(): void {
  box = document.createElement("div");
  box.className = "ui-tooltip";
  box.popover = "manual";
  box.setAttribute("role", "tooltip");
  document.body.append(box);
  // Also when nothing showed yet: a press or a key ends the wait.
  const end = () => {
    hide();
    goneAt = -Infinity;
  };
  window.addEventListener("keydown", (e) => { if (!MODIFIERS.has(e.key)) end(); }, true);
  window.addEventListener("pointerdown", end, true);
  window.addEventListener("wheel", end, { capture: true, passive: true });
  window.addEventListener("blur", end);
}

window.addEventListener("pointerdown", () => (pressing = true), true);
for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => (pressing = false), true);

export const tooltip: Action<HTMLElement, Tip> = (node, first) => {
  let tip = first;
  const enter = (e: PointerEvent) => {
    if (e.pointerType !== "touch" && e.buttons === 0) start(node, tip);
  };
  const focus = () => {
    if (!pressing && node.matches(":focus-visible")) start(node, tip);
  };
  const leave = () => {
    if (current === node) hide();
  };
  node.addEventListener("pointerenter", enter);
  node.addEventListener("pointerleave", leave);
  node.addEventListener("focus", focus);
  node.addEventListener("blur", leave);
  return {
    update(next) {
      const same = next.label === tip.label && next.key === tip.key && next.detail === tip.detail;
      tip = next;
      if (same || current !== node) return;
      fill(node, tip);
      if (shown) place(node);
    },
    destroy: leave,
  };
};
