<script lang="ts">
  // The popup of Text: the colour of the text in shapes (inspector spec, "Text colour in the inspector").
  import { COLORS, type StyleChanges } from "../engine";
  import type { Choice } from "./choice";
  import ColorPopup from "./ColorPopup.svelte";
  import { coloured, type StyleGiver } from "./styleGiver";
  import { AS_OUTLINE, isColor, textColors } from "./styleLists";

  let { value, line, give }: { /** As ShapeChoice has it. */ value: string | null; /** The colour of the outlines. */ line: string | null; give: StyleGiver } = $props();

  const KINDS: Choice[] = [
    { value: AS_OUTLINE.value, name: AS_OUTLINE.name, detail: "The text follows the colour of the outline", spoken: "Text as the outline" },
    { value: "own", name: "Own colour", detail: "The text keeps its colour when the outline gets another" },
  ];

  const colorChange = (textColor: string): StyleChanges => ({ textColor });
  /** One of its own starts as what the text has now, so that nothing jumps. */
  const pickKind = (kind: string) => give.change({ textColor: kind === AS_OUTLINE.value ? null : isColor(value) ? value : (line ?? COLORS[0].value) });
</script>

<ColorPopup
  label="Text colour"
  items={textColors().filter((c) => isColor(String(c.value)))}
  {value}
  kinds={{ label: "Where the colour is from", items: KINDS, selected: value === null ? null : isColor(value) ? "own" : value, onpick: pickKind }}
  {...coloured(give, colorChange)}
/>
