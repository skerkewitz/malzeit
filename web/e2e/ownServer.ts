// A server of a test's own, for tests that need other options than the server the rest share.
import { spawn } from "node:child_process";

/** Runs `python3 <command>`, a script that takes the options of server/run.py and what comes
 * after it, on a port the system picks; calls `use` with its address and stops it afterwards. */
export async function withServer(command: string[], use: (address: string) => Promise<void>): Promise<void> {
  const server = spawn("python3", [...command, "--host", "127.0.0.1", "--port", "0"], { stdio: ["ignore", "pipe", "ignore"] });
  const stopped = new Promise<void>((resolve) => server.on("exit", () => resolve()));
  // With port 0 the system picks a free port, and the server prints the address it got.
  const address = await new Promise<string>((resolve, reject) => {
    let printed = "";
    server.stdout.on("data", (chunk: Buffer) => {
      printed += chunk.toString();
      const port = /http:\/\/localhost:(\d+)\//.exec(printed)?.[1];
      if (port) resolve(`http://127.0.0.1:${port}`);
    });
    server.on("error", reject);
    server.on("exit", (code) => reject(new Error(`the server stopped with ${code}: ${printed}`)));
  });
  await use(address);
  server.kill();
  await stopped;
}
