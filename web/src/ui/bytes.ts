// Sizes in bytes as people read them, for the inspector and the tuning panel.

/** "812 B", "312 KB" or "1.4 MB", counting 1024 bytes to a KB. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
