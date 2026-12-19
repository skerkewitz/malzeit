// The one set of inline icons, on a 24 x 24 grid and drawn as strokes in the current colour
// (ADR-6HK9Y204: nothing is loaded from outside). Icon.svelte draws them.

export const ICONS = {
  select: "M6 3l12 9-5.5 1L16 20l-2.5 1-3.5-7L6 18z",
  lasso: "M12 5c4.4 0 8 2 8 4.5S16.4 14 12 14 4 12 4 9.5 7.6 5 12 5zM7 13c-1 1.5-.5 3.5 1.5 4S10 19 9 21",
  pen: "M4 19c3-1 4-6 7-9s5-4 7-3-1 4-4 7-6 4-7 7",
  line: "M5 19 19 5",
  rect: "M4 6h16v12H4z",
  ellipse: "M12 6c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6z",
  arrow: "M5 19 19 5M10 5h9v9",
  text: "M5 6V4h14v2M12 4v16M9 20h6",
  note: "M4 4h16v10l-6 6H4zM20 14h-6v6",
  eraser: "m15 4 5 5-9 9H7l-3-3zM10 9l5 5M9 20h11",
  recognise: "M3 4h9v9H3zM16.5 11a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM14 4.5c1.5-1 3-1 4 0s1 2.5 0 3.5",
  mermaid: "M3 9h6v6H3zM15 4h6v6h-6zM15 14h6v6h-6zM9 12h3m0-5v10m0-10h3m-3 10h3",
  open: "M4 19V6h6l2 2h8v11zM4 11h16",
  save: "M12 4v11m-5-5 5 5 5-5M5 19h14",
  export: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9h.01",
  newBoard: "M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9 14h6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  leave: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10",
  undo: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  redo: "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
  menu: "M4 7h16M4 12h16M4 17h16",
  minus: "M6 12h12",
  plus: "M12 6v12M6 12h12",
  panel: "M4 5h16v14H4zM15 5v14",
  copy: "M9 9h11v11H9zM5 15V4h11",
  check: "m5 12 5 5 9-10",
  chevronDown: "m7 10 5 5 5-5",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
} as const;

export type IconName = keyof typeof ICONS;
