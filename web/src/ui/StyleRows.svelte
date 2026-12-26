<script lang="ts">
  // The rows of the inspector for the style of the selection or of a tool, each with its popup (inspector spec, "One row for each property",
  // "The popup of a row"). Which rows there are and what they say is worked out in inspectorRows.ts. The parent makes a new one for another
  // selection, so that what was typed or dragged goes to the objects it was meant for.
  import { untrack } from "svelte";
  import { areaOf, outlineOf, type BoardObject, type StyleChanges } from "../engine";
  import ArcPopup from "./ArcPopup.svelte";
  import ChoiceRow from "./ChoiceRow.svelte";
  import ColorPopup from "./ColorPopup.svelte";
  import CornersPopup from "./CornersPopup.svelte";
  import { typing } from "./fieldValue.svelte";
  import FillPopup from "./FillPopup.svelte";
  import FontPopup from "./FontPopup.svelte";
  import FormatPopup from "./FormatPopup.svelte";
  import HeadPopup from "./HeadPopup.svelte";
  import InspectorRow from "./InspectorRow.svelte";
  import { inspectorRows, lineName, textsFollow, type InspectorRow as Row, type RowId } from "./inspectorRows";
  import LayoutPopup from "./LayoutPopup.svelte";
  import LinePopup from "./LinePopup.svelte";
  import ShadowPopup from "./ShadowPopup.svelte";
  import ShapePopup from "./ShapePopup.svelte";
  import StrokePopup from "./StrokePopup.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { coloured, type StyleGiver } from "./styleGiver";
  import { noteFills, ROUTE_CHOICES, shadowColors } from "./styleLists";
  import TextPopup from "./TextPopup.svelte";

  let {
    choice,
    drawn = [],
    selected = [],
    open,
    onopen,
    onswapheads,
    onchange,
    onpreview,
  }: {
    choice: StyleChoice;
    /** The objects it is for as they show now, and as they are; left out for the next ones of a tool. */
    drawn?: readonly BoardObject[];
    selected?: readonly BoardObject[];
    /** The row whose popup is open, of those here and elsewhere in the inspector. */
    open: string | null;
    onopen: (row: string | null) => void;
    /** Swaps the heads of the selected connectors; left out where there is nothing to swap. */
    onswapheads?: (() => void) | undefined;
    onchange: (changes: StyleChanges, ids?: string[]) => void;
    onpreview: (changes: StyleChanges | null, ids?: string[]) => void;
  } = $props();

  const ids = untrack(() => (selected.length ? selected.map((o) => o.id) : undefined));
  const give: StyleGiver = {
    change: (changes, of) => onchange(changes, of ?? ids),
    preview: (changes, of) => onpreview(changes, of ?? ids),
  };
  /** What has a line, for the settings of lines. */
  let lined = $derived(selected.length ? selected.filter((o) => (areaOf(o) ? outlineOf(areaOf(o)!) !== "none" : true)).map((o) => o.id) : undefined);

  let last: Row[] = [];
  let rows = $derived.by(() => (last = kept(inspectorRows(choice, drawn), last)));

  /** The open row stays while a number is typed in its popup, also when the number would take the row away, as a width of 0 does. */
  function kept(now: Row[], before: Row[]): Row[] {
    const at = before.findIndex((r) => r.id === open);
    if (!typing.number || at < 0 || now.some((r) => r.id === open)) return now;
    const above = new Set(before.slice(0, at).map((r) => r.id));
    const place = now.filter((r) => above.has(r.id)).length;
    return [...now.slice(0, place), before[at], ...now.slice(place)];
  }
</script>

{#snippet popup(id: RowId)}
  {#if id === "fill" && choice.area}
    <FillPopup area={choice.area} {give} />
  {:else if id === "line"}
    <LinePopup {choice} name={lineName(choice)} follows={textsFollow(drawn)} {give} />
  {:else if id === "text" && choice.shape?.textColor}
    <TextPopup value={choice.shape.textColor.value} line={choice.color} {give} />
  {:else if id === "paper" && choice.paper}
    <ColorPopup label="Paper" items={noteFills()} value={choice.paper.value} {...coloured(give, (noteColor) => ({ noteColor }))} />
  {:else if id === "shape" && choice.shape}
    <ShapePopup shape={choice.shape} {give} />
  {:else if id === "corners" && choice.shape}
    <CornersPopup shape={choice.shape} {give} />
  {:else if id === "arc" && choice.shape?.arc}
    <ArcPopup arc={choice.shape.arc} {give} />
  {:else if id === "stroke"}
    <StrokePopup {choice} ids={lined} {give} />
  {:else if id === "shadow" && choice.shadow}
    <ShadowPopup shadow={choice.shadow} {give} />
  {:else if id === "shadowColour" && choice.shadow?.custom}
    <ColorPopup label="Shadow colour" items={shadowColors()} value={choice.shadow.custom.color} {...coloured(give, (color) => ({ shadow: { color } }))} />
  {:else if id === "route" && choice.connector}
    <ChoiceRow label="Route" items={ROUTE_CHOICES} selected={choice.connector.route} onpick={(route) => give.change({ connector: { route } })} />
  {:else if (id === "start" || id === "end") && choice.connector}
    <HeadPopup of={id === "start" ? "Start" : "End"} connector={choice.connector} {onswapheads} {give} />
  {:else if id === "font"}
    <FontPopup {choice} {give} />
  {:else if id === "layout"}
    <LayoutPopup {choice} {give} />
  {:else if id === "format"}
    <FormatPopup {choice} notes={choice.kind === "note"} {give} />
  {/if}
{/snippet}

{#each rows as row (row.id)}
  <InspectorRow {row} open={open === row.id} onopen={(on) => onopen(on ? row.id : null)}>{@render popup(row.id)}</InspectorRow>
{/each}
