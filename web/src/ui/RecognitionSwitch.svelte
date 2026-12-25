<script lang="ts">
  // The switch for live shape recognition (shape-recognition spec). The toolbar and the tool
  // option bar of the pen show it with the same value and handler, so the two are one switch.
  import Button from "./Button.svelte";

  let { recognizing, onrecognize }: { recognizing: boolean; onrecognize: () => void } = $props();
</script>

<Button
  class="recognise"
  tip={{ label: "Recognise shapes", detail: recognizing ? "On, while drawing with the pen" : "Off" }}
  icon="recognise"
  aria-pressed={recognizing}
  onclick={onrecognize}
>
  <span class={["track", { on: recognizing }]}><span class="knob"></span></span>
</Button>

<style>
  :global(.recognise) {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 7px;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text-2);
    cursor: pointer;
  }

  :global(.recognise:hover) {
    background: var(--ui-hover);
  }

  :global(.recognise[aria-pressed="true"]) {
    color: var(--ui-accent);
  }

  .track {
    position: relative;
    width: 22px;
    height: 12px;
    border-radius: 6px;
    background: var(--ui-off);
    transition: background 0.12s;
  }

  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: var(--ui-raise);
    transition: left 0.12s;
  }

  .track.on {
    background: var(--ui-accent);
  }

  .track.on .knob {
    left: 12px;
  }
</style>
