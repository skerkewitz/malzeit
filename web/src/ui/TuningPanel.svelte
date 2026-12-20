<script lang="ts">
  // A prototype aid, shown with ?tune in the address: try pen, shape recognition and picture
  // settings while drawing.
  import { onDestroy, untrack } from "svelte";
  import {
    DEFAULT_PEN,
    DEFAULT_PICTURE_SETTINGS,
    DEFAULT_RECOGNITION,
    PEN_LIMITS,
    PICTURE_LIMITS,
    RECOGNITION_LIMITS,
    type EncodeReport,
    type Engine,
    type PenSettings,
    type PictureSettings,
    type RecognitionSettings,
  } from "../engine";
  import { formatBytes } from "./bytes";
  import { clearPenSettings, savePenSettings } from "./penSettings";
  import { clearPictureSettings, savePictureSettings } from "./pictureSettings";
  import { clearTuning, saveTuning } from "./recognition";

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

  let tuning: RecognitionSettings = $state(untrack(() => engine.getRecognition().settings));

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
    { key: "maxCorners", label: "Max. corners" },
    { key: "minRun", label: "Min. run vs stroke" },
    { key: "minTurn", label: "Min. corner turn (°)" },
  ];

  function applyTuning(): void {
    engine.setRecognition({ settings: $state.snapshot(tuning) });
    saveTuning($state.snapshot(tuning));
  }

  function resetTuning(): void {
    tuning = { ...DEFAULT_RECOGNITION };
    engine.setRecognition({ settings: { ...DEFAULT_RECOGNITION } });
    clearTuning();
  }

  let picture: PictureSettings = $state(untrack(() => engine.getPictureSettings()));
  let last: EncodeReport | null = $state(null);
  onDestroy(untrack(() => engine.onStateChange((s) => (last = s.lastPicture))));

  const pictureFields: { key: keyof PictureSettings; label: string; show: (v: number) => string }[] = [
    { key: "maxPixels", label: "Pixel budget", show: (v) => `${(v / 1_000_000).toFixed(2)} MP` },
    { key: "pngLimit", label: "PNG up to", show: formatBytes },
    { key: "jpegQuality", label: "JPEG quality", show: (v) => v.toFixed(2) },
    { key: "maxBytes", label: "Largest picture", show: formatBytes },
  ];

  function applyPicture(): void {
    engine.setPictureSettings($state.snapshot(picture));
    savePictureSettings($state.snapshot(picture));
  }

  function resetPicture(): void {
    picture = { ...DEFAULT_PICTURE_SETTINGS };
    engine.setPictureSettings({ ...DEFAULT_PICTURE_SETTINGS });
    clearPictureSettings();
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
  {#each recognitionFields as field (field.key)}
    <label>
      <span>{field.label} <output>{tuning[field.key]}</output></span>
      <input
        type="range"
        min={RECOGNITION_LIMITS[field.key].min}
        max={RECOGNITION_LIMITS[field.key].max}
        step={RECOGNITION_LIMITS[field.key].step}
        bind:value={tuning[field.key]}
        oninput={applyTuning}
      />
    </label>
  {/each}
  <button type="button" onclick={resetTuning}>Defaults</button>
  <h2>Pictures</h2>
  {#each pictureFields as field (field.key)}
    <label>
      <span>{field.label} <output>{field.show(picture[field.key])}</output></span>
      <input
        type="range"
        min={PICTURE_LIMITS[field.key].min}
        max={PICTURE_LIMITS[field.key].max}
        step={PICTURE_LIMITS[field.key].step}
        bind:value={picture[field.key]}
        oninput={applyPicture}
      />
    </label>
  {/each}
  <button type="button" onclick={resetPicture}>Defaults</button>
  {#if last}
    <p class="last" aria-label="Last picture">
      Last: {last.original.width} × {last.original.height}<br />
      PNG {formatBytes(last.pngBytes)}{#if last.jpegBytes !== null}, JPEG {formatBytes(last.jpegBytes)}{/if}
    </p>
  {/if}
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

  .last {
    margin: 8px 0 0;
    color: #555;
  }
</style>
