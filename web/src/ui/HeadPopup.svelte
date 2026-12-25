<script lang="ts">
  // The popup of Start or End (inspector spec, "Connectors in the inspector", "Swap heads in the inspector"): the head, where the line stops
  // at an object it sticks to, and the swap of both heads.
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import type { ConnectorChoice } from "./styleChoice";
  import type { StyleGiver } from "./styleGiver";
  import { ENDS, STARTS } from "./styleLists";

  let { of, connector, onswapheads, give }: { of: "Start" | "End"; connector: ConnectorChoice; /** Left out where there is nothing to swap. */ onswapheads?: (() => void) | undefined; give: StyleGiver } = $props();

  let start = $derived(of === "Start");
  let exact = $derived(start ? connector.startExact : connector.endExact);
  let places = $derived<Choice[]>([
    { value: "edge", name: "At the edge", detail: "The line stops at the object's outline", spoken: `${of} at the edge` },
    { value: "place", name: "At its place", detail: "The line goes on to the place in the object it sticks to", spoken: `${of} at its place` },
  ]);
</script>

<ChoiceRow label="{of} head" look="fives" items={start ? STARTS : ENDS} selected={start ? connector.startHead : connector.endHead} onpick={(head) => give.change({ connector: start ? { startHead: head } : { endHead: head } })} />
{#if exact}
  <ChoiceRow label="{of} stops" items={places} selected={exact.on === null ? null : exact.on ? "place" : "edge"} onpick={(v) => give.change(start ? { startExact: v === "place" } : { endExact: v === "place" })} />
{/if}
{#if onswapheads}
  <Button class="ui-button" tip={{ label: "Swap heads", detail: "The start gets the head of the end, and the end that of the start" }} icon="swap" iconSize={14} text="Swap heads" onclick={onswapheads} />
{/if}
