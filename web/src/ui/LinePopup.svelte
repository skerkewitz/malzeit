<script lang="ts">
  // The popup of Outline, Line, and Text for texts alone (inspector spec, "None as the colour of an outline", "The colour of a text without its
  // own"). Only shapes and frames without a line beside them have the kinds: nothing else can do without its line. Thin is for frames, whose edge
  // has no width of its own until somebody gives it one.
  import { type StyleChanges } from "../engine";
  import type { Choice } from "./choice";
  import ColorPopup from "./ColorPopup.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { coloured, type StyleGiver } from "./styleGiver";
  import { highlightColors, lineColors, NO_FILL } from "./styleLists";

  let { choice, name, follows, give }: { choice: StyleChoice; name: "Outline" | "Line" | "Text"; /** Texts have the colour too. */ follows: boolean; give: StyleGiver } = $props();

  let shape = $derived(choice.shape);
  let area = $derived(choice.area);
  let onFrames = $derived(!!area?.frames && !shape);
  let kinds = $derived<Choice[]>([
    {
      value: "none",
      name: "None",
      detail: onFrames ? "The frame shows its fill alone" : "The shape shows its fill and its text alone",
      spoken: "No outline",
      ...(area && !area.canLackOutline && { off: onFrames ? "Nothing of the frame would be left to see: it has no fill" : "Nothing of the shape would be left to see: it has no fill" + (shape?.kind === "arc" ? "" : " and no text") }),
    },
    ...(area?.frames ? [{ value: "thin", name: "Thin", detail: "The edge of a new frame: one pixel at every zoom", spoken: "Thin edge" }] : []),
    { value: "plain", name: "Plain", detail: "One colour", spoken: "Plain outline" },
  ]);
  let label = $derived(name === "Text" ? "Text colour" : name === "Outline" ? "Outline colour" : area ? "Outline and line colour" : "Line colour");

  /** A colour also gives those shapes and frames an outline that have none. */
  const colorChange = (color: string): StyleChanges => ({ color, ...(area && { outlined: true }) });
  const pickKind = (kind: string) => give.change(kind === "none" ? { outline: "none" } : kind === "thin" ? { thin: true } : { outlined: true });
</script>

<ColorPopup
  {label}
  items={choice.highlights ? highlightColors() : lineColors()}
  value={choice.colors ? choice.color : NO_FILL.value}
  kinds={area && !choice.lines ? { label: "Outline or none", items: kinds, selected: area.edge, onpick: pickKind } : undefined}
  note={follows ? (shape?.textColor ? "Other texts have this colour too." : "Texts have this colour too.") : undefined}
  {...coloured(give, colorChange)}
/>
