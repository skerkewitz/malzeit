<script lang="ts">
  // The popup of Shape: every kind, by what it means first (shape-meanings spec).
  import ChoiceRow from "./ChoiceRow.svelte";
  import type { ShapeChoice } from "./styleChoice";
  import type { StyleGiver } from "./styleGiver";
  import { KIND_GROUPS } from "./styleLists";

  let { shape, give }: { shape: ShapeChoice; give: StyleGiver } = $props();
</script>

{#each KIND_GROUPS as group (group.name)}
  <div>
    <span class="ui-group-title" aria-hidden="true">{group.name}</span>
    <ChoiceRow label={group.name} look="fours" iconSize={16} items={group.items} selected={shape.kind} onpick={(shapeKind) => give.change({ shapeKind })} />
  </div>
{/each}

<style>
  .ui-group-title {
    margin-bottom: 4px;
  }
</style>
