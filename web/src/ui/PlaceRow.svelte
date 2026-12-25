<script lang="ts">
  // The row right below the inspector's heading: where the selection is and how large (inspector spec, "Position and size"). It
  // follows what is dragged, also by others. The fields are in its popup.
  import type { Snippet } from "svelte";
  import { inTenths, type Engine } from "../engine";
  import InspectorRow from "./InspectorRow.svelte";
  import { placeExtras } from "./inspectorRows";
  import { followDrawn } from "./placement";

  let { engine, ids, opacities, open, onopen, children }: { engine: Engine; ids: string[]; /** Of each group and single object, none for frames. */ opacities: readonly number[]; open: boolean; onopen: (open: boolean) => void; children: Snippet } = $props();

  const read = () => engine.placeOf(ids);
  let place = $state.raw(read());
  $effect(() =>
    followDrawn(engine, () => {
      const next = read();
      if (JSON.stringify(next) !== JSON.stringify(place)) place = next;
    }),
  );

  let numbers = $derived(place ? [["X", place.x], ["Y", place.y], ["W", place.w], ["H", place.h]].map(([name, n]) => ({ name, n: String(inTenths(n as number)) })) : []);
  let extras = $derived(placeExtras(place?.angle == null ? null : inTenths(place.angle), opacities));
  let says = $derived([...numbers.map(({ name, n }) => `${name} ${n}`), ...extras].join(", "));
</script>

{#snippet values()}
  <span class="place">
    {#each numbers as { name, n } (name)}<span><i>{name}</i>{n}</span>{/each}
    {#each extras as extra, i (i)}<span>{extra}</span>{/each}
  </span>
{/snippet}

<InspectorRow row={{ name: "Position and size", value: says }} wide={values} {open} {onopen} {children} />

<style>
  .place {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 1px 9px;
    min-width: 0;
    padding: 4px 0;
    font-size: var(--ui-small);
    font-variant-numeric: tabular-nums;
  }

  .place span {
    white-space: nowrap;
  }

  i {
    margin-right: 3px;
    color: var(--ui-text-2);
    font-style: normal;
  }
</style>
