// Runs a program without a shell, so a title, branch name, or body that holds
// quotes or `$` never reaches an interpreter.

import { spawn } from "node:child_process";

export interface ExecOptions {
  /** Text to send to the program's standard input. */
  readonly input?: string;
  /** Return the result of a program that fails, instead of throwing. */
  readonly allowFailure?: boolean;
  /** Environment variables to add for this program. */
  readonly env?: Readonly<Record<string, string>>;
  /** The directory to run the program in. */
  readonly cwd?: string;
}

export interface ExecResult {
  readonly stdout: string;
  readonly exitCode: number;
}

/** Runs `command` with `args`. Throws on a nonzero exit unless `allowFailure` is set. */
export function exec(command: string, args: readonly string[], options: ExecOptions = {}): Promise<ExecResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, [...args], { stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, ...options.env }, ...(options.cwd === undefined ? {} : { cwd: options.cwd }) });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString("utf8")));
    child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString("utf8")));
    child.on("error", reject);
    child.on("close", (code) => {
      const exitCode = code ?? 1;
      if (exitCode !== 0 && options.allowFailure !== true) {
        reject(new Error(`${command} ${args.join(" ")} failed with exit code ${exitCode}: ${stderr.trim()}`));
        return;
      }
      resolve({ stdout, exitCode });
    });
    child.stdin.end(options.input ?? "");
  });
}
