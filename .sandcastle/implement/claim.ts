// The first step of an implement run: choose the next issue, check that it is
// safe to start, and mark it picked. It holds the default workflow token only.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { AGENT_EMAIL } from "../shared/identity.ts";
import { applyEvent, comment, listIssues } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { branchFor } from "./branch.ts";
import { pickNext } from "./queue.ts";
import { refusalFor } from "./refuse.ts";

async function branchAuthors(repository: string, branch: string): Promise<string[]> {
  const result = await gh(["api", `repos/${repository}/compare/main...${branch}`, "--jq", "[.commits[].commit.author.email]"], {
    allowFailure: true,
  });
  if (result.exitCode !== 0) {
    return []; // The branch doesn't exist yet.
  }
  const parsed: unknown = JSON.parse(result.stdout);
  return Array.isArray(parsed) ? parsed.filter((email): email is string => typeof email === "string") : [];
}

async function hasOpenPr(branch: string): Promise<boolean> {
  const { stdout } = await gh(["pr", "list", "--head", branch, "--state", "open", "--json", "number", "--jq", "length"]);
  return Number(stdout.trim()) > 0;
}

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const repository = requireEnv("GITHUB_REPOSITORY");

  const issue = pickNext(await listIssues(LABELS.implement));
  if (issue === undefined) {
    console.log("The implement queue is empty.");
    setOutput("picked", "");
    return;
  }

  const branch = branchFor(issue.number);
  const refusal = refusalFor({
    body: issue.body,
    labels: issue.labels,
    hasOpenPr: await hasOpenPr(branch),
    branchAuthorEmails: await branchAuthors(repository, branch),
    agentEmail: AGENT_EMAIL,
  });
  if (refusal !== undefined) {
    await applyEvent(issue.number, "stopped");
    await comment(issue.number, `The implementer didn't start (${refusal.reason}). ${refusal.detail}`);
    console.log(`Refused issue #${issue.number}: ${refusal.reason}`);
    setOutput("picked", "");
    return;
  }

  await applyEvent(issue.number, "picked");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "issue.json"), JSON.stringify(issue, null, 2));
  setOutput("picked", String(issue.number));
  setOutput("branch", branch);
}

if (isMain(import.meta.url)) {
  await main();
}
