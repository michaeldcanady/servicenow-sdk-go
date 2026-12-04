// Small helpers for the scripts that workflows run.

import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Returns the environment variable `name`, or throws when it is unset or empty. */
export function requireEnv(name: string, env: NodeJS.ProcessEnv = process.env): string {
  const value = env[name];
  if (value === undefined || value === "") {
    throw new Error(`the environment variable ${name} is required`);
  }
  return value;
}

/** Reports whether the module at `moduleUrl` is the script that Node started. */
export function isMain(moduleUrl: string, argv: readonly string[] = process.argv): boolean {
  return argv[1] !== undefined && fileURLToPath(moduleUrl) === argv[1];
}

/** Sets a step output for later steps. Without GITHUB_OUTPUT, prints the pair. */
export function setOutput(name: string, value: string, env: NodeJS.ProcessEnv = process.env): void {
  const file = env["GITHUB_OUTPUT"];
  if (file === undefined || file === "") {
    console.log(`${name}=${value}`);
    return;
  }
  appendFileSync(file, `${name}=${value}\n`);
}
