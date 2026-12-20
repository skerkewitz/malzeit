// How a room's messages travel: Server-Sent Events from the server, POST to it (ADR-6HPH4VR6).
// Everything above this file sees only the Transport interface and JSON messages, so that
// another transport can take its place by replacing this file.

/** Whether the room can be reached: still joining, joined, lost for now, or gone for good. */
export type TransportState = "connecting" | "open" | "lost" | "gone";

/** A message from the server; `type` says which. */
export type Incoming = { type: string } & Record<string, unknown>;

/** A message to the server; `type` says which. */
export type Outgoing = { type: string } & Record<string, unknown>;

/** Why a batch did not reach the room. */
export class SendError extends Error {
  /** The HTTP status, or 0 when the server could not be reached. */
  constructor(readonly status: number) {
    super(status ? `The server answered ${status}.` : "The server could not be reached.");
  }
}

export interface Transport {
  /** Sends a batch of messages, in order; resolves once the server took them, rejects with
   * a SendError otherwise. */
  send(messages: Outgoing[]): Promise<void>;
  /** Sends a last batch as the page goes away, without waiting for an answer. */
  sendLast(messages: Outgoing[]): void;
  onMessage(listener: (message: Incoming) => void): void;
  onState(listener: (state: TransportState) => void): void;
  close(): void;
}

/** How long to wait before opening the event stream again after the browser gave up. */
export const RETRY_DELAY = 2000;

/** The transport over EventSource and fetch, for room `room` as client `client`. */
export class SseTransport implements Transport {
  private source: EventSource | null = null;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private closed = false;
  private readonly messageListeners: ((message: Incoming) => void)[] = [];
  private readonly stateListeners: ((state: TransportState) => void)[] = [];
  private readonly messagesUrl: string;

  constructor(
    private readonly room: string,
    private readonly client: string,
    private readonly name: string,
  ) {
    this.messagesUrl = `/api/rooms/${room}/messages`;
    // After the listeners are in place, so the first state reaches them.
    queueMicrotask(() => this.open());
  }

  onMessage(listener: (message: Incoming) => void): void {
    this.messageListeners.push(listener);
  }

  onState(listener: (state: TransportState) => void): void {
    this.stateListeners.push(listener);
  }

  async send(messages: Outgoing[]): Promise<void> {
    let response: Response;
    try {
      response = await fetch(this.messagesUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: this.client, messages }),
      });
    } catch {
      throw new SendError(0);
    }
    if (!response.ok) throw new SendError(response.status);
  }

  sendLast(messages: Outgoing[]): void {
    const body = JSON.stringify({ client: this.client, messages });
    if (!navigator.sendBeacon?.(this.messagesUrl, body)) {
      void fetch(this.messagesUrl, { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.retry);
    this.source?.close();
    this.source = null;
  }

  private open(): void {
    if (this.closed) return;
    this.setState("connecting");
    const query = new URLSearchParams({ client: this.client, name: this.name });
    const source = new EventSource(`/api/rooms/${this.room}/events?${query}`);
    this.source = source;
    source.onopen = () => this.setState("open");
    source.onmessage = (e: MessageEvent<string>) => {
      let message: unknown;
      try {
        message = JSON.parse(e.data);
      } catch {
        return;
      }
      if (typeof message === "object" && message !== null && typeof (message as Incoming).type === "string") {
        for (const listener of this.messageListeners) listener(message as Incoming);
      }
    };
    source.onerror = () => {
      if (this.closed || this.source !== source) return;
      // While CONNECTING the browser tries again by itself; once CLOSED it has given up,
      // which an answer such as 404 for a room that is gone also causes.
      if (source.readyState !== EventSource.CLOSED) {
        this.setState("lost");
        return;
      }
      source.close();
      this.source = null;
      void this.whyClosed();
    };
  }

  /** Asks the server whether the room is still there, after the event stream was refused. */
  private async whyClosed(): Promise<void> {
    let status = 0;
    try {
      status = (await fetch(this.messagesUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"client":"","messages":[]}' })).status;
    } catch {
      status = 0;
    }
    if (this.closed) return;
    if (status === 404) {
      this.setState("gone");
      return;
    }
    this.setState("lost");
    this.retry = setTimeout(() => this.open(), RETRY_DELAY);
  }

  private setState(state: TransportState): void {
    for (const listener of this.stateListeners) listener(state);
  }
}
