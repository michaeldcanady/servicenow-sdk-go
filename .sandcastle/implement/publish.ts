// The last step of an implement run. It checks the agent's work, pushes the
// branch, opens the pull request, and reports the lifecycle event. It holds the
// GitHub App token and runs no model.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { gh, git } from "../shared/gh.ts";
import { applyEvent, comment, parseStoredIssue } from "../shared/issue.ts";
import { branchFor } from "./branch.ts";
import { guardChanges } from "./guard.ts";
import { MAX_RESUMES } from "../resume/due.ts";
import { STOP_SIGNALS, eventFor, judge, type Outcome } from "./outcome.ts";
import { prBody, prTitle } from "./pr-body.ts";
import type { RunResult } from "./implement.ts";

/** Returns git settings that send a token as a header, so it never appears in a command line. */
function authEnv(token: string): Record<string, string> {
  const credentials = Buffer.from(`x-access-token:${token}`).toString("base64");
  return {
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "http.https://github.com/.extraheader",
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${credentials}`,
  };
}

async function changedPaths(branch: string): Promise<string[]> {
  const { stdout } = await git(["diff", "--name-only", `origin/main...${branch}`]);
  return stdout.split("\n").filter((line) => line !== "");
}

function describe(outcome: Outcome): string {
  switch (outcome.kind) {
    case "complete":
      return "The implementer finished.";
    case "stopped":
      return `The implementer stopped (${outcome.signal}: ${STOP_SIGNALS[outcome.signal]}). ${outcome.reason}`;
    case "failed":
      return `The implementer failed. ${outcome.reason}`;
    case "limit":
      return `The implementer hit a usage limit, so the factory queues it again after the limit resets, up to ${MAX_RESUMES} times. ${outcome.reason}`;
  }
}

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const appToken = requireEnv("APP_TOKEN");
  const runUrl = requireEnv("RUN_URL");
  const issue = parseStoredIssue(JSON.parse(readFileSync(join(outDir, "issue.json"), "utf8")));
  const result = JSON.parse(readFileSync(join(outDir, "result.json"), "utf8")) as RunResult;
  const branch = branchFor(issue.number);

  let outcome = judge(result.stdout, result.commits);
  let humanReview = false;

  if (outcome.kind === "complete") {
    await git(["fetch", join(outDir, "branch.bundle"), `+HEAD:refs/heads/${branch}`]);
    const guard = guardChanges(await changedPaths(branch));
    if (guard.kind === "refuse") {
      outcome = { kind: "stopped", signal: "SPEC_PROTECTED", reason: guard.reason };
    } else {
      humanReview = guard.humanReview;
    }
  }

  if (outcome.kind !== "complete") {
    await applyEvent(issue.number, eventFor(outcome));
    await comment(issue.number, `${describe(outcome)}\n\nRun: ${runUrl}`);
    return;
  }

  const title = prTitle(issue.labels, issue.title);
  if (title === undefined) {
    throw new Error(`issue #${issue.number} has no type label, which the preflight check should have refused`);
  }
  const notesPath = join(outDir, "notes.md");
  const notes = existsSync(notesPath) ? readFileSync(notesPath, "utf8") : "";
  const review = humanReview ? "This change touches paths that need human review.\n\n" : "";

  await git(["push", "origin", `${branch}:refs/heads/${branch}`], { env: authEnv(appToken) });
  await gh(["pr", "create", "--base", "main", "--head", branch, "--title", title, "--body-file", "-"], {
    input: prBody(issue.number, `${review}${notes}`),
    env: { GH_TOKEN: appToken },
  });
  await applyEvent(issue.number, "pr-opened");
}

if (isMain(import.meta.url)) {
  await main();
}
