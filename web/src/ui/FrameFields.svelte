<script lang="ts">
  // The name and the grid of the selected frame in the inspector (frames spec).
  import { MAX_FRAME_NAME, type Engine, type EngineState } from "../engine";
  import { GRID_SIZES, NO_GRID, stepOf } from "./gridSizes";

  let { engine, frame }: { engine: Engine; frame: NonNullable<EngineState["frame"]> } = $props();

  function rename(field: HTMLInputElement): void {
    engine.setFrame([frame.id], { name: field.value });
    // An empty name leaves the one it had.
    field.value = frame.name;
  }
</script>

<div class="ui-row">
  <label class="ui-key" for="frame-name">Name</label>
  <input id="frame-name" class="ui-field" maxlength={MAX_FRAME_NAME} value={frame.name} onchange={(e) => rename(e.currentTarget)} />
</div>
<div class="ui-row">
  <label class="ui-key" for="frame-grid">Grid</label>
  <select id="frame-grid" class="ui-field" value={frame.grid === null ? NO_GRID : String(frame.grid)} onchange={(e) => engine.setFrame([frame.id], { grid: stepOf(e.currentTarget.value) })}>
    {#each GRID_SIZES as size (size.value)}
      <option value={size.value}>{size.name}</option>
    {/each}
  </select>
</div>
