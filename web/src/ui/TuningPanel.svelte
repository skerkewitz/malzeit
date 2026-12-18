<script lang="ts">
  // A prototype aid, shown with ?tune in the address: try pen settings while drawing.
  import { untrack } from "svelte";
  import { DEFAULT_PEN, PEN_LIMITS, type Engine, type PenSettings } from "../engine";
  import { clearPenSettings, savePenSettings } from "./penSettings";

  let { engine }: { engine: Engine } = $props();
  // The engine does not change while the panel is shown; read its settings once.
  let settings: PenSettings = $state(untrack(() => engine.getSettings()));

  const fields: { key: keyof PenSettings; label: string; unit: string }[] = [
    { key: "smoothing", label: "Smoothing", unit: "" },
    { key: "minDistance", label: "Min. point distance", unit: " px" },
    { key: "width", label: "Width", unit: "" },
  ];

  function apply(): void {
    engine.setSettings(settings);
    savePenSettings(settings);
  }

  function reset(): void {
    settings = { ...DEFAULT_PEN };
    engine.setSettings(settings);
    clearPenSettings();
  }
</script>

<aside>
  <h2>Pen tuning</h2>
  {#each fields as field (field.key)}
    <label>
      <span>{field.label} <output>{settings[field.key]}{field.unit}</output></span>
      <input
        type="range"
        min={PEN_LIMITS[field.key].min}
        max={PEN_LIMITS[field.key].max}
        step={PEN_LIMITS[field.key].step}
        bind:value={settings[field.key]}
        oninput={apply}
      />
    </label>
  {/each}
  <button type="button" onclick={reset}>Defaults</button>
</aside>

<style>
  aside {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 220px;
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.95);
    font: 13px system-ui, sans-serif;
    color: #333;
  }

  h2 {
    margin: 0 0 8px;
    font-size: 13px;
  }

  label {
    display: block;
    margin-bottom: 8px;
  }

  label span {
    display: flex;
    justify-content: space-between;
  }

  input {
    width: 100%;
  }

  button {
    font: inherit;
  }
</style>
