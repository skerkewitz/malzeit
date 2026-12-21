<script lang="ts">
  // The switch for live shape recognition (shape-recognition spec). The toolbar and the pen's
  // row show it with the same value and handler, so the two are one switch.
  import Icon from "./Icon.svelte";
  import { tooltip } from "./tooltip";

  let { recognizing, onrecognize }: { recognizing: boolean; onrecognize: () => void } = $props();

  // Keeps the focus where it is, so a click does not end the text being written.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<button
  type="button"
  class="switch"
  use:tooltip={{ label: "Recognise shapes", detail: recognizing ? "On, while drawing with the pen" : "Off" }}
  aria-label="Recognise shapes"
  aria-pressed={recognizing}
  onmousedown={keepFocus}
  onclick={onrecognize}
>
  <Icon name="recognise" size={16} />
  <span class="track"><span class="knob"></span></span>
</button>

<style>
  .switch {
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

  .switch:hover {
    background: var(--ui-hover);
  }

  .switch[aria-pressed="true"] {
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

  .switch[aria-pressed="true"] .track {
    background: var(--ui-accent);
  }

  .switch[aria-pressed="true"] .knob {
    left: 12px;
  }
</style>
