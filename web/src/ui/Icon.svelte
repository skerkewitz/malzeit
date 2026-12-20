<script lang="ts">
  import { FILLED, ICONS, type IconName } from "./icons";

  let { name, size = 16 }: { name: IconName; size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={ICONS[name]} />{#if FILLED[name]}<path class="filled" d={FILLED[name]} />{/if}</svg>

<style>
  svg {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .filled {
    fill: currentColor;
  }
</style>
