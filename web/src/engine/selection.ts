// The ids of the selected objects, and which was picked first (layout spec, "Keep the first in
// place"). Only picking one by one makes a first: a box, a lasso or select all has none.
export class Selection extends Set<string> {
  private firstId: string | null = null;

  /** An id of the object or group picked first, or null when there is none. */
  get first(): string | null {
    return this.firstId;
  }

  /** Adds the object or group `ids` that the user clicked. */
  pick(ids: ReadonlySet<string>): void {
    const alone = this.size === 0;
    for (const id of ids) this.add(id);
    if (alone) this.firstId = this.oldest();
  }

  override delete(id: string): boolean {
    const had = super.delete(id);
    // The one picked next takes its place.
    if (had && id === this.firstId) this.firstId = this.oldest();
    return had;
  }

  override clear(): void {
    super.clear();
    this.firstId = null;
  }

  private oldest(): string | null {
    for (const id of this) return id;
    return null;
  }
}
