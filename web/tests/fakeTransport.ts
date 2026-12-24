// A room's transport without a server: what a session sends is kept in `batches`, and the test
// says what arrives and how the connection is.
import { SendError, type Incoming, type Outgoing, type Transport, type TransportState } from "../src/room/transport";

export class FakeTransport implements Transport {
  readonly batches: Outgoing[][] = [];
  /** The batch of sendLast, once the user left. */
  last: Outgoing[] | null = null;
  failWith: number | null = null;
  /** The reason the server names with `failWith`. */
  reason: string | null = null;
  /** While set, a batch sent never gets an answer, as on a slow network. */
  hold = false;
  private message: (m: Incoming) => void = () => {};
  private stateListener: (s: TransportState) => void = () => {};
  async send(messages: Outgoing[]) {
    this.batches.push(messages);
    if (this.hold) await new Promise(() => {});
    if (this.failWith !== null) throw new SendError(this.failWith, this.reason);
  }
  sendLast(messages: Outgoing[]) {
    this.batches.push(messages);
    this.last = messages;
  }
  onMessage(l: (m: Incoming) => void) {
    this.message = l;
  }
  onState(l: (s: TransportState) => void) {
    this.stateListener = l;
  }
  close() {}
  deliver(m: Incoming) {
    this.message(m);
  }
  state(s: TransportState) {
    this.stateListener(s);
  }
  changes() {
    return this.batches.flat().filter((m) => m.type === "change");
  }
}
