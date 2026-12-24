<script lang="ts">
  // The name and the grids of the selected frame in the inspector (inspector spec, "Frame
  // details"; frames spec). It belongs to one frame for as long as it stands: whoever shows it puts it into
  // a `{#key}` with the frame's id.
  import { untrack } from "svelte";
  import { MAX_FRAME_NAME, type Engine, type EngineState } from "../engine";
  import FrameGrids from "./FrameGrids.svelte";
  import { textField } from "./typedField";

  let { engine, frame }: { engine: Engine; frame: NonNullable<EngineState["frame"]> } = $props();

  // The name goes to the frame it was typed for, also when `frame` is gone by then.
  const id = untrack(() => frame.id);
</script>

<div class="ui-row">
  <label class="ui-key" for="frame-name">Name</label>
  <input id="frame-name" class="ui-field" maxlength={MAX_FRAME_NAME} value={frame.name} {@attach textField({ shown: () => frame?.name ?? "", take: (name) => engine.setFrame([id], { name }) })} />
</div>
<h4 class="ui-key grids">Grids</h4>
<FrameGrids {engine} {frame} />

<style>
  .grids {
    margin: 8px 0 4px;
    font-weight: normal;
  }
</style>
