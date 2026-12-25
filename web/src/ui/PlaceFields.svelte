<script lang="ts">
  // Where the selection is and how large, as numbers (inspector spec, "Position and size"): X, Y, W and H, the
  // lock for the proportions, and the angle of a single object that can be turned. The fields follow what is dragged, also by others, and a typed value is
  // one change. The parent makes a new one for another selection, so that a value goes to what it was typed for.
  import { inTenths, type Engine, type PlaceField } from "../engine";
  import Button from "./Button.svelte";
  import { followDrawn } from "./placement";
  import type { StyleChoice } from "./styleChoice";
  import { tooltip, type Tip } from "./tooltip.svelte";
  import { numberField } from "./typedField";

  let {
    engine,
    ids,
    ratio,
    onratio,
  }: {
    engine: Engine;
    ids: string[];
    /** Whether the selection keeps its proportions; null leaves the lock out. */
    ratio: StyleChoice["keepRatio"];
    onratio: (on: boolean) => void;
  } = $props();

  const read = () => engine.placeOf(ids);
  let place = $state.raw(read());
  $effect(() =>
    followDrawn(engine, () => {
      const next = read();
      if (JSON.stringify(next) !== JSON.stringify(place)) place = next;
    }),
  );

  const FIELDS: { field: PlaceField; label: string; name: string }[] = [
    { field: "x", label: "X", name: "X" },
    { field: "y", label: "Y", name: "Y" },
    { field: "w", label: "W", name: "Width" },
    { field: "h", label: "H", name: "Height" },
  ];
  const ANGLE = { field: "angle", label: "∠", name: "Angle" } as const;
  let fields = $derived(place?.angle == null ? FIELDS : [...FIELDS, ANGLE]);

  const shown = (field: PlaceField) => (place && place[field] !== null ? String(inTenths(place[field])) : "");
  /** What the field being typed in showed before: it does not follow meanwhile. */
  let typing: { field: PlaceField; from: string } | null = $state.raw(null);

  function take(field: PlaceField, value: number): void {
    engine.setPlace(ids, field, value);
    place = read();
  }

  /** A side without a length, such as the height of a horizontal line, has nothing to scale. */
  const isFixed = (field: PlaceField) => !place || place.fixed !== null || ((field === "w" || field === "h") && place[field] === 0);

  function tip(field: PlaceField, name: string): Tip {
    const from = place?.frame ? `From the top left corner of ${place.frame.name || "the frame"}` : "From the board's origin";
    const own = (field === "w" || field === "h") && place && (place.angle ?? 0) % 90 !== 0;
    const detail = [...(field === "x" || field === "y" ? [from] : []), ...(own ? ["Along its own side"] : []), ...(field === "angle" ? ["In degrees, clockwise"] : []), ...(place?.fixed === "stuck" ? ["Not to be typed, as an end sticks to an object"] : [])].join(". ");
    return { label: name, ...(detail && { detail }) };
  }
</script>

<div class="place" role="group" aria-label="Position and size">
  {#each fields as { field, label, name } (field)}
    <label class={["cell", field]}>
      <span class="ui-key" aria-hidden="true">{label}</span>
      <input
        class={["ui-field", { framed: place?.frame && (field === "x" || field === "y") }]}
        type="number"
        inputmode="decimal"
        step="any"
        aria-label={name}
        readonly={isFixed(field)}
        value={typing?.field === field ? typing.from : shown(field)}
        oninput={() => (typing ??= { field, from: shown(field) })}
        onchange={() => (typing = null)}
        onblur={() => (typing = null)}
        {@attach tooltip(() => tip(field, name))}
        {@attach numberField({ shown: () => shown(field), take: (value) => take(field, value) })}
      />
    </label>
  {/each}
  {#if ratio}
    <Button
      class="ui-icon-btn ui-small ratio"
      tip={{ label: "Keep proportions", detail: ratio.always ? "Texts and diagrams always do" : "Width and height keep their ratio when resized" }}
      icon={ratio.on === false ? "unlock" : "lock"}
      iconSize={14}
      aria-pressed={ratio.on ?? "mixed"}
      disabled={ratio.always}
      onclick={() => onratio(ratio.on !== true)}
    />
  {/if}
</div>

<style>
  /* Two by two; the lock stands beside W and H, and its column stays without it. */
  .place {
    display: grid;
    grid-template-columns: 1fr 1fr 26px;
    align-items: center;
    gap: 4px 6px;
    padding: 0 12px 8px;
  }

  .cell {
    display: grid;
    grid-template-columns: 12px 1fr;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .w {
    grid-area: 2 / 1;
  }

  .h {
    grid-area: 2 / 2;
  }

  .angle {
    grid-area: 3 / 1;
  }

  .place :global(.ratio) {
    grid-area: 2 / 3;
  }

  .place :global(.ratio[aria-pressed="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  /* On, and with no choice. */
  .place :global(.ratio:disabled) {
    opacity: 0.5;
  }

  /* Objects that differ: a neutral dashed edge, as for colours. */
  .place :global(.ratio[aria-pressed="mixed"]) {
    border: 1px dashed var(--ui-text-3);
    color: var(--ui-text-2);
  }

  /* Counts from a frame. */
  .framed:not(:focus) {
    background: var(--ui-accent-soft);
  }

  input:read-only {
    color: var(--ui-text-2);
  }

  input:read-only:not(.framed) {
    background: none;
  }

  input:read-only:hover {
    border-color: transparent;
  }
</style>
