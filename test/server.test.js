import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("static server", () => {
  let child;
  let port;

  before(async () => {
    port = 18000 + Math.floor(Math.random() * 1000);
    child = spawn(process.execPath, ["server.js"], {
      cwd: root,
      env: { ...process.env, PORT: String(port), HOST: "127.0.0.1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const started = Promise.race([
      once(child.stdout, "data"),
      once(child, "exit").then(([code]) => {
        throw new Error(`server exited early with ${code}`);
      }),
    ]);
    await started;
  });

  after(() => {
    child.kill("SIGTERM");
  });

  it("serves the app shell and module files", async () => {
    const home = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Daily Ops & Job-Hunt Tracker/);

    const streaks = await fetch(`http://127.0.0.1:${port}/js/streaks.js`);
    assert.equal(streaks.status, 200);
    assert.match(streaks.headers.get("content-type"), /javascript/);
  });

  it("rejects path traversal", async () => {
    const response = await fetch(`http://127.0.0.1:${port}/../package.json`);
    assert.equal(response.status, 404);
  });
});
