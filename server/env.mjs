import { existsSync } from "node:fs";
import { resolve } from "node:path";

export function loadLocalEnv() {
  const envFile = resolve(process.cwd(), ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
}
