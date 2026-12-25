// A burst of keys or of turns of the wheel over a control is one change. The board shows it while it goes on, and the
// change is made once nothing more comes, or when the control ends it earlier, as before a press on the board: while the
// button is down the board takes no change, and after a click other objects can be selected.

/** How long a burst waits for more before it is one change. */
const BURST_MS = 400;

export interface Burst {
  /** Waits for more, from now on. */
  wait(): void;
  /** Whether one still waits. */
  waiting(): boolean;
  /** Ends the burst now, if one still waits. */
  settle(): void;
  /** Waits no longer, without ending what waited. */
  stop(): void;
}

/** A burst that ends with `end`, which calls `stop`. */
export function burstOf(end: () => void): Burst {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  return {
    wait() {
      stop();
      timer = setTimeout(end, BURST_MS);
    },
    waiting: () => timer !== undefined,
    settle() {
      if (timer !== undefined) end();
    },
    stop,
  };
}
