// The first job of a review. It decides whether to review, then writes what
// the reviewer reads: the pull request facts, the diff, and the spec. It holds
// the default read-only token and runs no model.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { formatIssue, viewIssue } from "../shared/issue.ts";
import { countRounds } from "../address-review/rounds.ts";
import { formatPr, isAgentBranch, shouldReview, specIssueNumber } from "./context.ts";
import { REVIEW_MARKER } from "./render.ts";

export interface PrInfo {
  readonly number: number;
  readonly headSha: string;
  readonly branch: string;
  readonly agent: boolean;
  readonly paths: readonly string[];
  readonly labels: readonly string[];
  readonly situation: "first" | "followup";
  readonly addressRounds: number;
  readonly prContext: string;
  readonly specContext: string;
  readonly specSource: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("expected an object");
  }
  return value as Record<string, unknown>;
}

function names(value: unknown, key: string): string[] {
  return Array.isArray(value) ? value.flatMap((entry: unknown) => (typeof asRecord(entry)[key] === "string" ? [String(asRecord(entry)[key])] : [])) : [];
}

async function main(): Promise<void> {
  const number = Number(requireEnv("PR_NUMBER"));
  const outDir = requireEnv("OUT_DIR");
  const repository = requireEnv("GITHUB_REPOSITORY");
  mkdirSync(outDir, { recursive: true });

  const fields = "number,title,body,author,headRefName,headRefOid,labels,isDraft,headRepository,headRepositoryOwner,commits,files";
  const view = asRecord(JSON.parse((await gh(["pr", "view", String(number), "--json", fields])).stdout));
  const owner = asRecord(view["headRepositoryOwner"])["login"];
  const repo = asRecord(view["headRepository"])["name"];
  const author = String(asRecord(view["author"])["login"] ?? "");
  const branch = String(view["headRefName"]);

  if (!shouldReview({ headRepository: `${String(owner)}/${String(repo)}`, baseRepository: repository, draft: view["isDraft"] === true, author })) {
    console.log(`Skipping pull request #${number}: a draft, a fork, or a bot.`);
    setOutput("go", "false");
    return;
  }

  const reviews = await gh(["api", `repos/${repository}/pulls/${number}/reviews`, "--paginate", "--jq", ".[].body"]);
  const labels = names(view["labels"], "name");
  const body = typeof view["body"] === "string" ? view["body"] : "";
  const commits = Array.isArray(view["commits"])
    ? view["commits"].map((commit: unknown) => `${String(asRecord(commit)["messageHeadline"])}\n${String(asRecord(commit)["messageBody"] ?? "")}`)
    : [];

  let specContext = "none";
  let specSource = "none";
  const issueNumber = specIssueNumber(body);
  if (issueNumber !== undefined) {
    const issue = await viewIssue(issueNumber);
    specContext = formatIssue(issue);
    specSource = `issue #${issueNumber}`;
  }

  const info: PrInfo = {
    number,
    headSha: String(view["headRefOid"]),
    branch,
    agent: isAgentBranch(branch),
    paths: names(view["files"], "path"),
    labels,
    situation: reviews.stdout.includes(REVIEW_MARKER) ? "followup" : "first",
    addressRounds: countRounds(commits),
    prContext: formatPr({ number, title: String(view["title"]), body, author, branch, labels }),
    specContext,
    specSource,
  };
  writeFileSync(join(outDir, "pr.json"), JSON.stringify(info, null, 2));
  writeFileSync(join(outDir, "diff.patch"), (await gh(["pr", "diff", String(number)])).stdout);
  setOutput("go", "true");
  setOutput("head_sha", info.headSha);
}

if (isMain(import.meta.url)) {
  await main();
}
