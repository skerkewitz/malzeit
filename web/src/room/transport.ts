// How a room's messages travel: Server-Sent Events from the server, POST to it (ADR-6HPH4VR6).
// Everything above this file sees only the Transport interface and JSON messages, so that
// another transport can take its place by replacing this file.

/** Whether the room can be reached: still joining, joined, lost for now, gone for good, or
 * closed to this page because the room uses a newer malzeit. */
export type TransportState = "connecting" | "open" | "lost" | "gone" | "outdated";

/** The status with which the server refuses a page whose version is lower than its room's
 * (room-server spec, "A room's malzeit version"; ADR-6HR66APX). */
export const OUTDATED = 409;

/** The header in which the server says, for programs, why it refused something (room-server spec, "A
 * refusal says why for programs"; ADR-6J34Q8J8). */
const REFUSAL_HEADER = "Malzeit-Refusal";

/** The server's reason in `response`, or null when it names none, as when a proxy answered. */
export function refusalOf(response: Response): string | null {
  return response.headers.get(REFUSAL_HEADER);
}

/** A message from the server; `type` says which. */
export type Incoming = { type: string } & Record<string, unknown>;

/** A message to the server; `type` says which. */
export type Outgoing = { type: string } & Record<string, unknown>;

/** Why a batch did not reach the room. */
export class SendError extends Error {
  /** The HTTP status, or 0 when the server could not be reached, and the server's reason if it
   * named one. */
  constructor(
    readonly status: number,
    readonly reason: string | null = null,
  ) {
    super(status ? `The server answered ${status}.` : "The server could not be reached.");
  }
}

export interface Transport {
  /** Sends a batch of messages, in order; resolves once the server took them, rejects with
   * a SendError otherwise. */
  send(messages: Outgoing[]): Promise<void>;
  /** Sends a last batch as the page goes away, without waiting for an answer. Its final
   * message always goes; of the messages before it, as many from the start as the page can
   * still send (`lastBatch`). */
  sendLast(messages: Outgoing[]): void;
  onMessage(listener: (message: Incoming) => void): void;
  onState(listener: (state: TransportState) => void): void;
  close(): void;
}

/** The most bytes a page can send as it goes away: browsers refuse a beacon or keepalive
 * request beyond 64 KiB, counted over all of them the page still has on their way (issue #58). */
export const LAST_LIMIT = 64 * 1024;

const encoder = new TextEncoder();

/** How many bytes `text` takes in UTF-8, as it goes over the wire. */
function bytes(text: string): number {
  return encoder.encode(text).length;
}

/**
 * The last batch that fits into `limit` bytes when `wrap` makes the request body: the final
 * message of `messages` always, after as many of the ones before it, from the start, as fit.
 * A prefix, not a pick, so that the server never gets a change without the ones before it.
 */
export function lastBatch(messages: Outgoing[], wrap: (messages: Outgoing[]) => string, limit = LAST_LIMIT): Outgoing[] {
  if (messages.length < 2) return messages;
  const final = messages[messages.length - 1]!;
  // JSON.stringify writes a list as its items, separated by commas: each message before the
  // final one adds its own length and one comma to the body with the final one alone.
  let size = bytes(wrap([final]));
  let count = 0;
  for (; count < messages.length - 1; count++) {
    size += bytes(JSON.stringify(messages[count])) + 1;
    if (size > limit) break;
  }
  return [...messages.slice(0, count), final];
}

/** How long to wait before opening the event stream again after the browser gave up. */
export const RETRY_DELAY = 2000;

/** The transport over EventSource and fetch, for room `room` as client `client`, from a page
 * that draws up to file format `version`. Every request says that version, and the event stream that this
 * page draws a picture of the board and tells what is selected when asked (room-server spec, "Which tab draws" and
 * "Whose page tells a selection"). */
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
    private readonly version: number,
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
        body: this.batch(messages),
      });
    } catch {
      throw new SendError(0);
    }
    if (!response.ok) throw new SendError(response.status, refusalOf(response));
  }

  sendLast(messages: Outgoing[]): void {
    if (messages.length === 0) return;
    const body = this.batch(lastBatch(messages, (m) => this.batch(m)));
    // When other requests of the page still use part of the limit, the beacon is refused:
    // then at least the final message goes, which is `leave`.
    const final = this.batch(messages.slice(-1));
    const post = (b: string) => void fetch(this.messagesUrl, { method: "POST", body: b, keepalive: true }).catch(() => {});
    if (!navigator.sendBeacon) return post(body);
    if (navigator.sendBeacon(this.messagesUrl, body) || (final !== body && navigator.sendBeacon(this.messagesUrl, final))) return;
    post(final);
  }

  private batch(messages: Outgoing[], client = this.client): string {
    return JSON.stringify({ client, version: this.version, messages });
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
    const query = new URLSearchParams({ client: this.client, name: this.name, version: String(this.version), draws: "1", selects: "1" });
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

  /** Asks the server whether the room is still there and takes this page, after the event
   * stream was refused: EventSource cannot read why. */
  private async whyClosed(): Promise<void> {
    let status = 0;
    try {
      status = (await fetch(this.messagesUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: this.batch([], "") })).status;
    } catch {
      status = 0;
    }
    if (this.closed) return;
    if (status === 404 || status === OUTDATED) {
      this.setState(status === 404 ? "gone" : "outdated");
      return;
    }
    this.setState("lost");
    this.retry = setTimeout(() => this.open(), RETRY_DELAY);
  }

  private setState(state: TransportState): void {
    for (const listener of this.stateListeners) listener(state);
  }
}
