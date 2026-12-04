// The GitHub CLI and git, as thin wrappers over exec.

import { exec, type ExecOptions, type ExecResult } from "./exec.ts";

export type GhOptions = ExecOptions;
export type GhResult = ExecResult;

export function gh(args: readonly string[], options: ExecOptions = {}): Promise<ExecResult> {
  return exec("gh", args, options);
}

export function git(args: readonly string[], options: ExecOptions = {}): Promise<ExecResult> {
  return exec("git", args, options);
}
