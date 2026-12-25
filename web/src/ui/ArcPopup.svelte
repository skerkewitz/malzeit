<script lang="ts">
  // The popup of Arc (inspector spec, "Angles and hole in the inspector").
  import { MAX_HOLE } from "../engine";
  import NumberField from "./NumberField.svelte";
  import type { ShapeChoice } from "./styleChoice";
  import { numbered, type StyleGiver } from "./styleGiver";

  let { arc, give }: { arc: NonNullable<ShapeChoice["arc"]>; give: StyleGiver } = $props();

  const inPercent = (share: number | null) => (share === null ? null : Math.round(share * 1e4) / 100);
</script>

<div class="setting">
  <span class="ui-key">Start</span>
  <NumberField label="Arc start" detail="In degrees from the top, clockwise" value={arc.start} max={360} {...numbered(give, (arcStart) => ({ arcStart }))} />
</div>
<div class="setting">
  <span class="ui-key">End</span>
  <NumberField label="Arc end" detail="In degrees from the top, clockwise. The same as the start makes a full ring" value={arc.end} max={360} {...numbered(give, (arcEnd) => ({ arcEnd }))} />
</div>
{#if arc.hole}
  <div class="setting">
    <span class="ui-key">Hole</span>
    <div class="pair">
      <NumberField label="Hole" detail="How much of the radius is empty, in percent" value={inPercent(arc.hole.share)} max={MAX_HOLE * 100} {...numbered(give, (percent) => ({ hole: percent / 100 }))} />
      <span class="ui-key">%</span>
    </div>
  </div>
{/if}
