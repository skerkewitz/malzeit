<script lang="ts">
  // The name, with the button that hides the title, and the grids of the selected frame in the inspector (inspector spec, "Frame
  // details"; frames spec). It belongs to one frame for as long as it stands: whoever shows it puts it into
  // a `{#key}` with the frame's id.
  import { untrack } from "svelte";
  import { MAX_FRAME_NAME, type Engine, type EngineState } from "../engine";
  import Button from "./Button.svelte";
  import FrameGrids from "./FrameGrids.svelte";
  import { textField } from "./typedField";

  let { engine, frame }: { engine: Engine; frame: NonNullable<EngineState["frame"]> } = $props();

  // The name goes to the frame it was typed for, also when `frame` is gone by then.
  const id = untrack(() => frame.id);
</script>

<div class="ui-row">
  <label class="ui-key" for="frame-name">Name</label>
  <div class="name">
    <input id="frame-name" class="ui-field" maxlength={MAX_FRAME_NAME} {@attach textField({ shown: () => frame?.name ?? "", take: (name) => engine.setFrame([id], { name }) })} />
    {#if !frame.inner}
      <Button
        class="ui-icon-btn ui-small"
        tip={{ label: frame.hideTitle ? "Show title" : "Hide title" }}
        icon={frame.hideTitle ? "eyeOff" : "eye"}
        iconSize={15}
        aria-pressed={frame.hideTitle}
        onclick={() => engine.setFrame([id], { hideTitle: !frame.hideTitle })}
      />
    {/if}
  </div>
</div>
<h4 class="ui-key grids">Grids</h4>
<FrameGrids {engine} {frame} />

<style>
  .name {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .name input {
    flex: 1;
    min-width: 0;
  }

  .grids {
    margin: 8px 0 4px;
    font-weight: normal;
  }
</style>
