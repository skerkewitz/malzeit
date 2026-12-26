<script lang="ts">
  // What is selected, for the heading of the inspector (inspector spec, "What is selected"): the kind of
  // one object with its short ID, or how many there are, with their kinds in the tooltip.
  import { linkTo, type BoardObject } from "../engine";
  import ObjectId from "./ObjectId.svelte";
  import { selectionName } from "./selectionName";
  import { tooltip } from "./tooltip.svelte";

  let { objects, locked }: { objects: readonly BoardObject[]; locked: boolean } = $props();

  let said = $derived(selectionName(objects));
</script>

<h3 class="ui-title" {@attach tooltip(() => (said.kinds ? { label: said.name, detail: said.kinds } : undefined))}>
  {said.name}{#if said.kinds}<span class="ui-unseen">({said.kinds})</span>{/if}
</h3>
{#if locked}<span class="about">Locked</span>{/if}
{#if objects.length === 1}{#key objects[0].id}<ObjectId id={objects[0].id} link={linkTo(objects[0])} />{/key}{/if}

<style>
  .about {
    color: var(--ui-text-3);
    font-size: var(--ui-small);
  }
</style>
