// Posts the weekly report as a comment on one issue, and creates the issue the
// first time. It holds the default token and runs no model.

import { isMain } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { BRANCH_PREFIX } from "../implement/branch.ts";
import { LABELS } from "../shared/labels.ts";
import { REPORT_TITLE, buildReport, formatReport, type IssueFacts, type PrFacts } from "./stats.ts";

interface PrRow extends PrFacts {
  readonly headRefName: string;
}

async function findReportIssue(): Promise<number | undefined> {
  const found = JSON.parse((await gh(["issue", "list", "--state", "all", "--search", `"${REPORT_TITLE}" in:title`, "--json", "number,title", "--limit", "20"])).stdout) as { number: number; title: string }[];
  return found.find((issue) => issue.title === REPORT_TITLE)?.number;
}

async function main(): Promise<void> {
  const until = new Date();
  const since = new Date(until.getTime() - 7 * 24 * 3_600_000);

  const factory: string[] = Object.values(LABELS);
  const issues = (JSON.parse((await gh(["issue", "list", "--state", "open", "--limit", "5000", "--json", "labels"])).stdout) as { labels: { name: string }[] }[])
    .map((issue): IssueFacts => ({ labels: issue.labels.map((label) => label.name) }))
    .filter((issue) => issue.labels.some((label) => factory.includes(label)));
  const prs = (JSON.parse((await gh(["pr", "list", "--state", "all", "--limit", "5000", "--json", "state,createdAt,mergedAt,closedAt,labels,headRefName"])).stdout) as (Omit<PrRow, "labels"> & { labels: { name: string }[] })[])
    .filter((pr) => pr.headRefName.startsWith(BRANCH_PREFIX))
    .map((pr): PrFacts => ({ state: pr.state, createdAt: pr.createdAt, mergedAt: pr.mergedAt, closedAt: pr.closedAt, labels: pr.labels.map((label) => label.name) }));

  const text = formatReport(buildReport({ since, issues, agentPrs: prs }), since, until);
  const existing = await findReportIssue();
  if (existing !== undefined) {
    await gh(["issue", "comment", String(existing), "--body-file", "-"], { input: text });
    return;
  }
  const created = await gh(["issue", "create", "--title", REPORT_TITLE, "--body-file", "-"], {
    input: `The factory posts a report here each Monday. Pin this issue to keep it easy to find. Automated workflows that close stale issues or look for similar issues should ignore it.\n\n${text}`,
  });
  console.log(created.stdout.trim());
}

if (isMain(import.meta.url)) {
  await main();
}
