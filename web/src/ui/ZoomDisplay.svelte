<script lang="ts">
  let { zoom, onreset }: { zoom: number; onreset: () => void } = $props();
</script>

<button type="button" title="Reset to 100%" onclick={onreset}>{Math.round(zoom * 100)}%</button>

<style>
  button {
    position: absolute;
    right: 12px;
    bottom: 12px;
    min-width: 4.5em;
    padding: 4px 10px;
    border: 1px solid #ddd;
    border-radius: 6px;
    background: #fff;
    color: #333;
    font: 13px system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  button:hover {
    background: #f4f4f4;
  }
</style>
