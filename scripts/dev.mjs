import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { loadLocalEnv } from "../server/env.mjs";

loadLocalEnv();

const apiPort = process.env.API_PORT ?? "3001";
const children = [
  spawn(process.execPath, [resolve("server/index.mjs")], {
    stdio: "inherit",
    env: { ...process.env, API_PORT: apiPort },
  }),
  spawn(process.execPath, [resolve("node_modules/vite/bin/vite.js"), "--host", "127.0.0.1"], {
    stdio: "inherit",
    env: { ...process.env, API_PORT: apiPort },
  }),
];

let stopping = false;
const stopChildren = () => {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill("SIGTERM");
  }
};

for (const child of children) {
  child.once("error", (error) => {
    console.error("Could not start a development process:", error.message);
    process.exitCode = 1;
    stopChildren();
  });
  child.once("exit", (code) => {
    if (!stopping) {
      process.exitCode = code ?? 1;
      stopChildren();
    }
  });
}

process.once("SIGINT", stopChildren);
process.once("SIGTERM", stopChildren);
