// Runs one role's agent through Sandcastle. The GitHub runner is the sandbox,
// so the run uses the no-sandbox provider and relies on the permission rules
// in permissions.ts plus the path guard that runs afterward.

import { Output, claudeCode, run, type RunResult } from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import { permissionsFor, type Access } from "./permissions.ts";
import { settingFor, type RoleName } from "./role.ts";

export interface AgentOptions {
  readonly role: RoleName;
  /** The role's situation, such as "first" for a reviewer. Defaults to "default". */
  readonly situation?: string;
  readonly access: Access;
  readonly prompt: string;
  /** The name that shows in the run log. */
  readonly name: string;
  /** Signals that end the run early. */
  readonly completionSignals?: readonly string[];
  /** Seconds of silence before the run fails. */
  readonly idleTimeoutSeconds?: number;
  /**
   * The directory to run in. Use a trusted checkout, never the code under
   * review, because Claude Code loads hooks and settings from its working
   * directory.
   */
  readonly cwd?: string;
  /**
   * Directories the agent may read and edit besides `cwd`. Claude Code doesn't
   * discover hooks or settings in these, so untrusted code belongs here.
   */
  readonly addDirs?: readonly string[];
}

function provider(options: AgentOptions) {
  const setting = settingFor(options.role, options.situation);
  const permissions = permissionsFor(options.access);
  return claudeCode(setting.model, {
    effort: setting.effort,
    ...(options.addDirs === undefined || options.addDirs.length === 0 ? {} : { extraArgs: ["--add-dir", ...options.addDirs] }),
    maxTurns: setting.limits.maxTurns,
    maxBudgetUsd: setting.limits.maxBudgetUsd,
    permissionMode: permissions.mode,
    config: { permissions: { allow: [...permissions.allow], deny: [...permissions.deny] } },
  });
}

function common(options: AgentOptions) {
  return {
    agent: provider(options),
    sandbox: noSandbox(),
    prompt: options.prompt,
    name: options.name,
    maxIterations: 1,
    ...(options.cwd === undefined ? {} : { cwd: options.cwd }),
    branchStrategy: { type: "head" } as const,
    ...(options.completionSignals === undefined ? {} : { completionSignal: [...options.completionSignals] }),
    ...(options.idleTimeoutSeconds === undefined ? {} : { idleTimeoutSeconds: options.idleTimeoutSeconds }),
  };
}

/** Runs the agent and returns the text inside `<tag>...</tag>` from its output. */
export async function runForText(options: AgentOptions, tag: string): Promise<RunResult & { output: string }> {
  return run({ ...common(options), output: Output.string({ tag }) });
}

/** Runs the agent and returns its result, including the commits it made. */
export async function runForCommits(options: AgentOptions): Promise<RunResult> {
  return run(common(options));
}

type Schema = Parameters<typeof Output.object>[0]["schema"];

/** Runs the agent and returns the JSON inside `<tag>...</tag>`, validated against `schema`. */
export async function runForObject<S extends Schema>(options: AgentOptions, tag: string, schema: S) {
  return run({ ...common(options), output: Output.object({ tag, schema, maxRetries: 1 }) });
}
