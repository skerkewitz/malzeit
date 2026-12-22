<script lang="ts">
  // The name and the grids of the selected frame in the inspector (inspector spec, "Frame
  // details"; frames spec).
  import { MAX_FRAME_NAME, type Engine, type EngineState } from "../engine";
  import FrameGrids from "./FrameGrids.svelte";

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
<h4 class="ui-key grids">Grids</h4>
<FrameGrids {engine} {frame} />

<style>
  .grids {
    margin: 8px 0 4px;
    font-weight: normal;
  }
</style>
