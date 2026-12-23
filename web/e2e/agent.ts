// The coding agent's tool, agent/malzeit-room/room.py, run as an agent runs it, for the browser tests.
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test as base } from "./room";

const TOOL = fileURLToPath(new URL("../../agent/malzeit-room/room.py", import.meta.url));

export interface Agent {
  /** Joins the room of `link` as Claude and stays until the test ends or it leaves. */
  join(link: string): Promise<void>;
  /** Runs one command, with `input` as JSON on standard input, and gives its answer. */
  run<T>(command: string[], input?: unknown): Promise<T>;
}

export const test = base.extend<{ agent: Agent }>({
  agent: async ({}, use, info) => {
    // A folder of the test's own, so that tests side by side do not find each other's agent.
    const env = { ...process.env, MALZEIT_AGENT_DIR: info.outputPath("agent"), PYTHONDONTWRITEBYTECODE: "1" };
    let joined: ChildProcess | undefined;
    const start = (args: string[]) => spawn("python3", [TOOL, ...args], { env, stdio: ["pipe", "pipe", "pipe"] });
    await use({
      join: (link) =>
        new Promise((resolve, reject) => {
          let said = "";
          joined = start(["join", link, "--name", "Claude"]);
          for (const stream of [joined.stdout!, joined.stderr!]) stream.on("data", (chunk: Buffer) => (said += chunk.toString()).includes("in the room as") && resolve());
          joined.on("exit", (code) => reject(new Error(`join stopped with ${code}: ${said}`)));
        }),
      run: <T>(command: string[], input?: unknown) =>
        new Promise<T>((resolve, reject) => {
          let out = "";
          let errors = "";
          const child = start(command);
          child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
          child.stderr.on("data", (chunk: Buffer) => (errors += chunk.toString()));
          child.on("close", (code) => (code === 0 ? resolve(JSON.parse(out) as T) : reject(new Error(errors))));
          child.stdin.end(input === undefined ? "" : JSON.stringify(input));
        }),
    });
    joined?.kill();
  },
});

/** What `change` answers, as far as the tests read it. */
export interface Changed {
  added: Record<string, string>;
}

/** A patch that adds a light blue box. */
export const box = (id: string, x: number, y: number) => ({ add: { id, type: "shape", shape: "rect", x, y, w: 120, h: 80, fill: "#a5d8ff" } });
