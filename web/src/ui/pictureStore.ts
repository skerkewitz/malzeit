// Keeping the pictures of the kept boards in the browser (board-storage spec, "Pictures come
// back"; design of add-images, "Browser storage"). The boards stay JSON in localStorage
// (storage.ts); their pictures, up to 4 MB each, go into IndexedDB, keyed by name, which
// needs no secure context and has room for far more than localStorage's few megabytes.
import { pictureFrom, type Picture } from "../engine";

const DATABASE = "malzeit";
const STORE = "pictures";
/** How long a stored picture is kept on start although no kept board shows it, in
 * milliseconds: a tab writes its board a little after the picture, and a tab starting in
 * between must not take the picture away. */
export const YOUNG = 60_000;

interface Stored {
  type: string;
  width: number;
  height: number;
  data: Blob;
  /** When it was written, from Date.now(). */
  added: number;
}

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export class PictureStore {
  private readonly database: Promise<IDBDatabase | null>;
  /** The pictures this page knows to be stored. */
  private readonly stored = new Set<string>();

  /** `onRefused` is called when the browser does not take a picture. */
  constructor(private readonly onRefused: () => void) {
    this.database = new Promise((resolve) => {
      try {
        const open = indexedDB.open(DATABASE, 1);
        open.onupgradeneeded = () => open.result.createObjectStore(STORE);
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => resolve(null);
        open.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  /** Stores `picture`, unless this page knows it is stored already and `again` is false. */
  async put(picture: Picture, again = false): Promise<void> {
    if (this.stored.has(picture.name) && !again) return;
    this.stored.add(picture.name);
    try {
      const db = await this.database;
      if (!db) throw new Error("no IndexedDB");
      const tx = db.transaction(STORE, "readwrite");
      const value: Stored = {
        type: picture.type,
        width: picture.width,
        height: picture.height,
        data: new Blob([picture.bytes as BlobPart], { type: picture.type }),
        added: Date.now(),
      };
      tx.objectStore(STORE).put(value, picture.name);
      await done(tx);
    } catch {
      this.stored.delete(picture.name);
      this.onRefused();
    }
  }

  /** The stored picture `name`, or null. */
  async get(name: string): Promise<Picture | null> {
    try {
      const db = await this.database;
      if (!db) return null;
      const value = (await request(db.transaction(STORE).objectStore(STORE).get(name))) as Stored | undefined;
      if (!value || !(value.data instanceof Blob)) return null;
      const picture = pictureFrom(new Uint8Array(await value.data.arrayBuffer()));
      if (!picture || picture.name !== name) return null;
      this.stored.add(name);
      return picture;
    } catch {
      return null;
    }
  }

  /** Removes the stored pictures that are not in `shown`, apart from those written in the
   * last YOUNG milliseconds. */
  async keepOnly(shown: ReadonlySet<string>): Promise<void> {
    try {
      const db = await this.database;
      if (!db) return;
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const now = Date.now();
      const cursor = store.openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (!c) return;
        const name = String(c.key);
        const value = c.value as Stored;
        if (!shown.has(name) && !(now - value.added < YOUNG)) {
          c.delete();
          this.stored.delete(name);
        }
        c.continue();
      };
      await done(tx);
    } catch {
      // What is not removed now is removed on a later start.
    }
  }
}
