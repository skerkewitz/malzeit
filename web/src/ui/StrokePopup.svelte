<script lang="ts">
  // The popup of Stroke: the width, the style and the ends of lines (inspector spec, "A width of 0", "Ends in the inspector"). It is for what
  // has a line, and leaves shapes without an outline as they are.
  import { type OutlineStyle, type StyleChanges } from "../engine";
  import ChoiceRow from "./ChoiceRow.svelte";
  import type { StyleChoice } from "./styleChoice";
  import type { StyleGiver } from "./styleGiver";
  import { DASHES, LINE_END_CHOICES, OUTLINES } from "./styleLists";
  import WidthControl from "./WidthControl.svelte";

  let { choice, ids, give }: { choice: StyleChoice; /** What has a line; left out for the next objects of a tool. */ ids: string[] | undefined; give: StyleGiver } = $props();

  let shape = $derived(choice.shape);
  let connector = $derived(choice.connector);
  const STYLES = OUTLINES.filter((o) => o.value !== "none");
  const NONE: StyleChanges = { outline: "none" };
</script>

<div class="setting">
  <span class="ui-key">Width</span>
  <WidthControl
    {ids}
    marks={choice.marks}
    value={choice.width}
    mixed="Mixed"
    onwidth={(width, of) => give.change({ width }, of)}
    onpreview={(width, of) => give.preview(width === null ? null : { width }, of)}
    zero={shape?.canLackOutline ? { onpick: (of) => give.change(NONE, of), onpreview: (of) => give.preview(NONE, of) } : undefined}
  />
</div>
{#if shape && shape.outlined !== false}
  <div class="setting">
    <span class="ui-key">{connector ? "Outline" : "Style"}</span>
    <ChoiceRow label="Outline style" items={STYLES} selected={shape.outline} onpick={(outline: OutlineStyle) => give.change({ outline }, ids)} />
  </div>
{/if}
{#if connector}
  <div class="setting">
    <span class="ui-key">{shape ? "Line" : "Style"}</span>
    <ChoiceRow label="Line style" items={DASHES} selected={connector.dash} onpick={(dash) => give.change({ connector: { dash } })} />
  </div>
{/if}
{#if choice.ends}
  <div class="setting">
    <span class="ui-key">Ends</span>
    <ChoiceRow label="Line ends" items={LINE_END_CHOICES} selected={choice.ends.value} onpick={(ends) => give.change({ ends })} />
  </div>
{/if}
