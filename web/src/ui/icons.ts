// The one set of inline icons, on a 24 x 24 grid and drawn as strokes 2 wide in the current
// colour (ADR-6J5CE00M: nothing is loaded from outside). Icon.svelte draws them.
//
// The standard icons are copied from Lucide 1.94.0 (lucide.dev; its licence is LICENSE-lucide),
// each with its Lucide name in a comment. `python3 dev/lucide_icon.py name=lucide-name.svg`
// turns an SVG of the lucide-static package into its line here. The icons without a comment are
// malzeit's own, drawn to match Lucide's: large on the grid, with rounded corners (ADR-6HVT2XQS).

export const ICONS = {
  image: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21",
  tree: "M4 4h7v5H4zM14 11h6v4h-6zM14 18h6v3h-6zM7 9v11h7M7 13h7",
  select: "M13.97 15.76a3 3 0 0 1 1.8-1.8l5.71-2.08a1 1 0 0 0-.1-1.8l-17-7a1 1 0 0 0-1.3 1.3l7 17a1 1 0 0 0 1.86-.04z", // mouse-pointer-2
  lasso: "M3.704 14.467a10 8 0 1 1 3.115 2.375M7 22a5 5 0 0 1-2-3.994M3 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0", // lasso
  pen: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", // pen
  highlighter: "M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4", // highlighter
  line: "M22 2 2 22", // slash
  rect: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-16a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  square: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", // square
  ellipse: "M2 12a10 7 0 1 0 20 0a10 7 0 1 0-20 0",
  circle: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0", // circle
  diamond: "M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0Z", // diamond
  roundrect: "M7 6h10a5 5 0 0 1 5 5v2a5 5 0 0 1-5 5h-10a5 5 0 0 1-5-5v-2a5 5 0 0 1 5-5z",
  cylinder: "M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0M3 5v14a9 3 0 0 0 18 0V5", // cylinder
  cloud: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9", // cloud
  start: "M7 7h10a5 5 0 0 1 0 10H7a5 5 0 0 1 0-10z",
  step: "M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z",
  person: "M8 6a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-6a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v6z",
  document: "M5 3h14a2 2 0 0 1 2 2v14c-6-4-12 5-18 1V5a2 2 0 0 1 2-2z",
  hexagon: "M5.76 6.57Q7 5 9 5L15 5Q17 5 18.24 6.57L21.26 10.43Q22.5 12 21.26 13.57L18.24 17.43Q17 19 15 19L9 19Q7 19 5.76 17.43L2.74 13.57Q1.5 12 2.74 10.43z",
  "parallelogram-right": "M6.11 7.79Q7 6 9 6L21 6Q23 6 22.11 7.79L17.89 16.21Q17 18 15 18L3 18Q1 18 1.89 16.21z",
  "parallelogram-left": "M1.89 7.79Q1 6 3 6L15 6Q17 6 17.89 7.79L22.11 16.21Q23 18 21 18L9 18Q7 18 6.11 16.21z",
  trapezoid: "M5.67 7.82Q6.5 6 8.5 6L15.5 6Q17.5 6 18.33 7.82L22.17 16.18Q23 18 21 18L3 18Q1 18 1.83 16.18z",
  "trapezoid-down": "M1.83 7.82Q1 6 3 6L21 6Q23 6 22.17 7.82L18.33 16.18Q17.5 18 15.5 18L8.5 18Q6.5 18 5.67 16.18z",
  "double-box": "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6.5 6v12M17.5 6v12",
  "double-circle": "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0",
  flag: "M2.85 7.47Q1.5 6 3.5 6L20 6Q22 6 22 8L22 16Q22 18 20 18L3.5 18Q1.5 18 2.85 16.53L5.65 13.47Q7 12 5.65 10.53z",
  polygon: "M3 5Q3 3 4.75 3.97L10.25 7.03Q12 8 13.83 7.19L19.17 4.81Q21 4 21 6L21 15Q21 17 19.12 17.68L11.88 20.32Q10 21 8.48 19.7L4.52 16.3Q3 15 3 13z",
  arc: "M5.64 19.36A9 9 0 1 1 18.36 19.36",
  shapeUnderlined: "M6 4v6a6 6 0 0 0 12 0V4M4 20L20 20", // underline
  shapeHexagon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16", // hexagon
  shapeBang: "M12 2l2.5 4.5 5-1.5-1.5 5 4 2-4 2 1.5 5-5-1.5L12 22l-2.5-4.5-5 1.5 1.5-5-4-2 4-2-1.5-5 5 1.5z",
  cornersNone: "M2 6h20v12H2z",
  cornersSmall: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z",
  cornersLarge: "M6 6h12a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4z",
  cornersPill: "M8 6h8a6 6 0 0 1 0 12H8a6 6 0 0 1 0-12z",
  cornersEach: "M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3",
  shapes: "M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM14 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0", // shapes
  textLeft: "M21 5H3M15 12H3M17 19H3", // text-align-start
  textCenter: "M21 5H3M17 12H7M19 19H5", // text-align-center
  textRight: "M21 5H3M21 12H9M21 19H7", // text-align-end
  solid: "M3 12h18",
  dashed: "M3 12h4M10 12h4M17 12h4",
  dotted: "M4 12h.01M9.33 12h.01M14.67 12h.01M20 12h.01",
  endsRound: "M21 8H9a4 4 0 0 0 0 8h12",
  swap: "m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16", // arrow-right-left
  endsFlat: "M21 8H5v8h16",
  raised: "M4 4h16v11H4zM6 19h12",
  sunken: "M3 4h18v16H3zM7 8h10M9 11h6",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  noOutline: "M4.93 4.93 19.07 19.07M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0", // ban
  arrow: "M5 19 19 5M8 5h11v11",
  text: "M12 4v16M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2M9 20h6", // type
  note: "M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM15 3v5a1 1 0 0 0 1 1h5", // sticky-note
  frame: "M22 6L2 6M22 18L2 18M6 2L6 22M18 2L18 22", // frame
  eraser: "M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21M5.082 11.09l8.828 8.828", // eraser
  laser: "M5 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0M11.5 12.5 21 3M8 8.5v1M8 22.5v1M1.5 16h-1",
  recognise: "M4 2h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM12 17a5 5 0 1 0 10 0a5 5 0 1 0-10 0M15 4c1.7-1.2 3.6-1.2 4.8 0s1.2 3.1 0 4.3",
  mermaid: "M3.5 9h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM17.5 3h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM17.5 15h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM8 12h4M12 6v12M12 6h4M12 18h4",
  open: "M6 14l1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2", // folder-open
  tag: "M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42zM7.5 7.5h.01",
  save: "M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5", // download
  export: "M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21M14 19l3 3v-5.5M17 22l3-3M7 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0", // image-down
  newBoard: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M9 15h6M12 18v-6", // file-plus
  link: "M11 6l1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13M13 18l-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11M9 15l6-6", // link
  leave: "M16 17l5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", // log-out
  scale: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M14 15H9v-5M16 3h5v5M21 3 9 15", // scaling
  rotateRight: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5", // rotate-cw
  rotateLeft: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5", // rotate-ccw
  undo: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11", // undo-2
  redo: "M15 14l5-5-5-5M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13", // redo-2
  menu: "M4 5h16M4 12h16M4 19h16", // menu
  minus: "M5 12h14", // minus
  showAll: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 8h8a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z", // fullscreen
  showSelection: "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2", // focus
  overview: "M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0zM15 5.764v15M9 3.236v15", // map
  zen: "M12 4c2.7 2.6 4 5.4 4 8.5s-1.3 5.4-4 7.5c-2.7-2.1-4-4.4-4-7.5S9.3 6.6 12 4zM7.7 9.5C5.7 9 3.900 9 2 9.5c.6 5.5 4 9.5 10 10.5M16.3 9.5c2-.5 3.8-.5 5.7 0-.6 5.5-4 9.5-10 10.5",
  plus: "M5 12h14M12 5v14", // plus
  panel: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2zM15 3v18", // panel-right
  copy: "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2zM4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", // copy
  cut: "M3 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8.12 8.12 12 12M20 4 8.12 15.88M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14.8 14.8 20 20", // scissors
  duplicate: "M15 12L15 18M12 15L18 15M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2zM4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", // copy-plus
  pipette: "M12 9l-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12M18 9l.4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3zM2 22l.414-.414", // pipette
  brush: "M14.622 17.897l-10.68-2.913M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0zM9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15", // paintbrush
  listChecks: "M13 5h8M13 12h8M13 19h8M3 17l2 2 4-4M3 7l2 2 4-4", // list-checks
  group: "M3 7V5c0-1.1.9-2 2-2h2M17 3h2c1.1 0 2 .9 2 2v2M21 17v2c0 1.1-.9 2-2 2h-2M7 21H5c-1.1 0-2-.9-2-2v-2M8 7h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zM11 12h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z", // group
  ungroup: "M13 14h6a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zM5 3h6a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z", // ungroup
  connected: "M5 3h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM7 11v4a2 2 0 0 0 2 2h4M15 13h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z", // workflow
  front: "M5 3h14M18 13l-6-6-6 6M12 7v14", // arrow-up-to-line
  forward: "M5 12l7-7 7 7M12 19V5", // arrow-up
  backward: "M12 5v14M19 12l-7 7-7-7", // arrow-down
  back: "M12 17V3M6 11l6 6 6-6M19 21H5", // arrow-down-to-line
  lock: "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4", // lock
  unlock: "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 9.9-1", // lock-open
  align: "M8 14h5a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM8 4h12a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM2 2v20", // align-start-vertical
  alignLeft: "M8 14h5a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM8 4h12a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM2 2v20", // align-start-vertical
  alignCenter: "M12 2v3M12 10v4M12 19v3M6 5h12a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2zM9 14h6a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2z",
  alignRight: "M4 4h12a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM11 14h5a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM22 22V2", // align-end-vertical
  alignTop: "M6 6h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2zM16 6h2a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM22 2H2", // align-start-horizontal
  alignMiddle: "M2 12h3M10 12h4M19 12h3M7 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2zM16 7h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z",
  alignBottom: "M6 2h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2zM16 9h2a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM22 22H2", // align-end-horizontal
  distributeAcross: "M3 2v20M21 2v20M11 6h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  distributeDown: "M2 3h20M2 21h20M8 9h8a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z",
  grid: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-14a2 2 0 0 1 2-2zM3 9h18M3 15h18M9 3v18M15 3v18", // grid-3x3
  eye: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0", // eye
  eyeOff: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49M14.084 14.158a3 3 0 0 1-4.242-4.242M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143M2 2l20 20", // eye-off
  snap: "M12 15l4 4M2.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.029-6.029a1 1 0 1 1 3 3l-6.029 6.029a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.365-6.367A1 1 0 0 0 8.716 4.282zM5 8l4 4", // magnet
  more: "M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0", // ellipsis-vertical
  check: "M20 6 9 17l-5-5", // check
  chevronDown: "M6 9l6 6 6-6", // chevron-down
  chevronUp: "M18 15l-6-6-6 6", // chevron-up
  search: "M21 21l-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0", // search
  edit: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4", // pencil
  grip: "M8 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M8 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M8 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0M14 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M14 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M14 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0", // grip-vertical
  pin: "M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z", // pin
  trash: "M10 11v6M14 11v6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", // trash-2
  crop: "M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2", // crop
  keyboard: "M10 8h.01M12 12h.01M14 8h.01M16 12h.01M18 8h.01M6 8h.01M7 16h10M8 12h.01M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-16a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z", // keyboard
  shortcuts: "M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3", // command
  help: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5M12 17h.01", // circle-question-mark
  legend: "M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM14 4h7M14 9h7M14 15h7M14 20h7", // layout-list
  guide: "M12 5v16M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z", // book-open
  info: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 16v-4M12 8h.01", // info
  code: "M16 18l6-6-6-6M8 6l-6 6 6 6", // code
  close: "M18 6 6 18M6 6l12 12", // x
  endNone: "M3 12h18",
  endArrow: "M3 12h18M15 7l6 5-6 5",
  endTriangle: "M3 12h12M15 7l6 5-6 5z",
  endHollowTriangle: "M3 12h12M15 7l6 5-6 5z",
  endDiamond: "M3 12h9M12 12l4.5-4 4.5 4-4.5 4z",
  endHollowDiamond: "M3 12h9M12 12l4.5-4 4.5 4-4.5 4z",
  endCircle: "M3 12h11M17.5 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
  endBar: "M3 12h18M21 6v12",
  endCross: "M3 12h14M13 8l8 8M21 8l-8 8",
  startNone: "M3 12h18",
  startArrow: "M3 12h18M9 7l-6 5 6 5",
  startTriangle: "M9 12h12M9 7l-6 5 6 5z",
  startHollowTriangle: "M9 12h12M9 7l-6 5 6 5z",
  startDiamond: "M12 12h9M3 12l4.5-4 4.5 4-4.5 4z",
  startHollowDiamond: "M12 12h9M3 12l4.5-4 4.5 4-4.5 4z",
  startCircle: "M10 12h11M6.5 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
  startBar: "M3 12h18M3 6v12",
  startCross: "M7 12h14M3 8l8 8M11 8l-8 8",
  routeStraight: "M3 20 21 4",
  routeElbow: "M3 20h9V4h9",
  routeCurve: "M3 20C3 9 21 15 21 4",
} as const;

export type IconName = keyof typeof ICONS;

/** Parts of icons that are filled as well as stroked: the filled connector heads. */
export const FILLED: Partial<Record<IconName, string>> = {
  endTriangle: "M15 7l6 5-6 5z",
  endDiamond: "M12 12l4.5-4 4.5 4-4.5 4z",
  endCircle: "M17.5 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
  startTriangle: "M9 7l-6 5 6 5z",
  startDiamond: "M3 12l4.5-4 4.5 4-4.5 4z",
  startCircle: "M6.5 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
};
