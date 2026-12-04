// The first job of the retrospective workflow. It closes out the issue of an
// agent pull request that ended, and for a merged one it collects the facts
// for the retrospector. It holds the default token and runs no model.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BRANCH_PREFIX } from "../implement/branch.ts";
import { formatPr } from "../pr-review/context.ts";
import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { applyEvent, viewIssue } from "../shared/issue.ts";
import { stageOf } from "../shared/lifecycle.ts";

/** Returns the issue number that an agent branch works on, or undefined for any other branch. */
export function issueOfBranch(branch: string): number | undefined {
  if (!branch.startsWith(BRANCH_PREFIX)) {
    return undefined;
  }
  const number = Number(branch.slice(BRANCH_PREFIX.length));
  return Number.isInteger(number) && number > 0 ? number : undefined;
}

async function main(): Promise<void> {
  const number = Number(requireEnv("PR_NUMBER"));
  const merged = requireEnv("PR_MERGED") === "true";
  const branch = requireEnv("PR_BRANCH");
  const outDir = requireEnv("OUT_DIR");
  const repository = requireEnv("GITHUB_REPOSITORY");

  const issueNumber = issueOfBranch(branch);
  if (issueNumber === undefined) {
    console.log(`Pull request #${number} isn't an agent pull request.`);
    setOutput("retro", "false");
    return;
  }
  const issue = await viewIssue(issueNumber);
  if (stageOf(issue.labels) === "PrOpen") {
    await applyEvent(issueNumber, merged ? "pr-merged" : "pr-closed");
  }
  if (!merged) {
    setOutput("retro", "false");
    return;
  }

  mkdirSync(outDir, { recursive: true });
  const view = JSON.parse((await gh(["pr", "view", String(number), "--json", "title,body,author,headRefName,labels,commits"])).stdout) as {
    title: string;
    body: string;
    author: { login: string };
    headRefName: string;
    labels: { name: string }[];
    commits: { messageHeadline: string }[];
  };
  const reviews = (await gh(["api", `repos/${repository}/pulls/${number}/reviews`, "--paginate", "--jq", ".[] | {state, body}"])).stdout;
  const summary = formatPr({ number, title: view.title, body: view.body, author: view.author.login, branch: view.headRefName, labels: view.labels.map((label) => label.name) });
  const activity = [`Commits:\n${view.commits.map((commit) => `- ${commit.messageHeadline}`).join("\n")}`, `Reviews (one JSON object per line):\n${reviews.slice(0, 12_000)}`].join("\n\n");
  writeFileSync(join(outDir, "retro-input.json"), JSON.stringify({ number, summary, activity }, null, 2));
  setOutput("retro", "true");
}

if (isMain(import.meta.url)) {
  await main();
}
