<script lang="ts">
  // A prototype aid, shown with ?tune in the address: try pen and shape recognition settings
  // while drawing.
  import { untrack } from "svelte";
  import { DEFAULT_PEN, PEN_LIMITS, RECOGNITION_LIMITS, type Engine, type PenSettings, type RecognitionSettings } from "../engine";
  import { clearPenSettings, savePenSettings } from "./penSettings";
  import { clearTuning, DEFAULT_TUNING, HOLD_LIMITS, saveTuning, type Tuning } from "./recognition";

  let { engine }: { engine: Engine } = $props();
  // The engine does not change while the panel is shown; read its settings once.
  let settings: PenSettings = $state(untrack(() => engine.getSettings()));

  const fields: { key: keyof PenSettings; label: string; unit: string }[] = [
    { key: "smoothing", label: "Smoothing", unit: "" },
    { key: "minDistance", label: "Min. point distance", unit: " px" },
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

  let tuning: Tuning = $state(untrack(() => {
    const { trigger, hold, settings } = engine.getRecognition();
    return { trigger, hold, settings };
  }));

  const recognitionFields: { key: keyof RecognitionSettings; label: string }[] = [
    { key: "minSize", label: "Min. size (px)" },
    { key: "closeGap", label: "Closed when gap below" },
    { key: "straightness", label: "Line straightness" },
    { key: "rectError", label: "Rectangle error" },
    { key: "ellipseError", label: "Ellipse error" },
    { key: "maxLoop", label: "Max. length vs outline" },
    { key: "headShare", label: "Head vs shaft" },
    { key: "headReach", label: "Head reach (px)" },
    { key: "headMinAngle", label: "Head min. angle (°)" },
    { key: "headMaxAngle", label: "Head max. angle (°)" },
  ];

  function applyTuning(): void {
    engine.setRecognition($state.snapshot(tuning));
    saveTuning($state.snapshot(tuning));
  }

  function resetTuning(): void {
    tuning = { ...DEFAULT_TUNING, settings: { ...DEFAULT_TUNING.settings } };
    engine.setRecognition($state.snapshot(tuning));
    clearTuning();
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
  <h2>Shape recognition</h2>
  <label>
    <span>Trigger</span>
    <select bind:value={tuning.trigger} onchange={applyTuning}>
      <option value="release">On release</option>
      <option value="hold">Hold still at the end</option>
      <option value="both">Release, shown early on hold</option>
    </select>
  </label>
  <label>
    <span>Hold time <output>{tuning.hold} ms</output></span>
    <input type="range" min={HOLD_LIMITS.min} max={HOLD_LIMITS.max} step={HOLD_LIMITS.step} bind:value={tuning.hold} oninput={applyTuning} />
  </label>
  {#each recognitionFields as field (field.key)}
    <label>
      <span>{field.label} <output>{tuning.settings[field.key]}</output></span>
      <input
        type="range"
        min={RECOGNITION_LIMITS[field.key].min}
        max={RECOGNITION_LIMITS[field.key].max}
        step={RECOGNITION_LIMITS[field.key].step}
        bind:value={tuning.settings[field.key]}
        oninput={applyTuning}
      />
    </label>
  {/each}
  <button type="button" onclick={resetTuning}>Defaults</button>
</aside>

<style>
  aside {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 220px;
    max-height: calc(100% - 24px);
    overflow-y: auto;
    box-sizing: border-box;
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
