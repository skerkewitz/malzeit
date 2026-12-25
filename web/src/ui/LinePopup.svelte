<script lang="ts">
  // The popup of Outline, Line, and Text for texts alone (inspector spec, "None as the colour of an outline", "The colour of a text without its
  // own"). Only shapes without a line beside them have the kinds: nothing else can do without its line.
  import { type StyleChanges } from "../engine";
  import type { Choice } from "./choice";
  import ColorPopup from "./ColorPopup.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { coloured, type StyleGiver } from "./styleGiver";
  import { highlightColors, lineColors, NO_FILL } from "./styleLists";

  let { choice, name, follows, give }: { choice: StyleChoice; name: "Outline" | "Line" | "Text"; /** Texts have the colour too. */ follows: boolean; give: StyleGiver } = $props();

  let shape = $derived(choice.shape);
  let kinds = $derived<Choice[]>([
    { value: "none", name: "None", detail: "The shape shows its fill and its text alone", spoken: "No outline", ...(shape && !shape.canLackOutline && { off: "Nothing of the shape would be left to see: it has no fill" + (shape.kind === "arc" ? "" : " and no text") }) },
    { value: "plain", name: "Plain", detail: "One colour", spoken: "Plain outline" },
  ]);
  let label = $derived(name === "Text" ? "Text colour" : name === "Outline" ? "Outline colour" : shape ? "Outline and line colour" : "Line colour");

  /** A colour also gives those shapes an outline that have none. */
  const colorChange = (color: string): StyleChanges => ({ color, ...(shape && { outlined: true }) });
  const pickKind = (kind: string) => give.change(kind === "none" ? { outline: "none" } : { outlined: true });
</script>

<ColorPopup
  {label}
  items={choice.highlights ? highlightColors() : lineColors()}
  value={choice.colors ? choice.color : NO_FILL.value}
  kinds={shape && !choice.lines ? { label: "Outline or none", items: kinds, selected: shape.outlined === null ? null : shape.outlined ? "plain" : "none", onpick: pickKind } : undefined}
  note={follows ? (shape?.textColor ? "Other texts have this colour too." : "Texts have this colour too.") : undefined}
  {...coloured(give, colorChange)}
/>
