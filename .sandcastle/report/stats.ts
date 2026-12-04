// Builds the weekly report from facts that report.ts reads from GitHub.

import { LABELS } from "../shared/labels.ts";
import { STAGES, stageOf, type Stage } from "../shared/lifecycle.ts";

export const REPORT_TITLE = "Factory weekly report";

export interface IssueFacts {
  readonly labels: readonly string[];
}

export interface PrFacts {
  readonly state: "OPEN" | "CLOSED" | "MERGED";
  readonly createdAt: string;
  readonly mergedAt: string | null;
  readonly closedAt: string | null;
  readonly labels: readonly string[];
}

export interface ReportInput {
  /** The start of the reporting week. */
  readonly since: Date;
  /** The open issues that carry a factory label. */
  readonly issues: readonly IssueFacts[];
  /** Every pull request that an agent opened, in any state. */
  readonly agentPrs: readonly PrFacts[];
}

export interface Report {
  readonly stages: Readonly<Record<Stage, number>>;
  readonly opened: number;
  readonly merged: number;
  readonly closedUnmerged: number;
  readonly needsHuman: number;
  readonly oneWay: number;
  readonly waiting: number;
  readonly drifted: number;
  readonly openCandidates: number;
}

function inWeek(time: string | null, since: Date): boolean {
  return time !== null && new Date(time).getTime() >= since.getTime();
}

export function buildReport(input: ReportInput): Report {
  const stages = Object.fromEntries(STAGES.map((stage) => [stage, 0])) as Record<Stage, number>;
  for (const issue of input.issues) {
    stages[stageOf(issue.labels)] += 1;
  }
  const has = (label: string) => input.issues.filter((issue) => issue.labels.includes(label)).length;
  const openPrs = input.agentPrs.filter((pr) => pr.state === "OPEN");
  return {
    stages,
    opened: input.agentPrs.filter((pr) => inWeek(pr.createdAt, input.since)).length,
    merged: input.agentPrs.filter((pr) => inWeek(pr.mergedAt, input.since)).length,
    closedUnmerged: input.agentPrs.filter((pr) => pr.state === "CLOSED" && pr.mergedAt === null && inWeek(pr.closedAt, input.since)).length,
    needsHuman: openPrs.filter((pr) => pr.labels.includes(LABELS.needsHuman)).length,
    oneWay: openPrs.filter((pr) => pr.labels.includes(LABELS.doorOneWay)).length,
    waiting: has(LABELS.waiting),
    drifted: has(LABELS.drifted),
    openCandidates: has(LABELS.candidate),
  };
}

/** Formats the report as Markdown. */
export function formatReport(report: Report, since: Date, until: Date): string {
  const day = (date: Date) => date.toISOString().slice(0, 10);
  const stageRows = (Object.entries(report.stages) as [Stage, number][]).filter(([stage, count]) => stage !== "Untracked" && count > 0).map(([stage, count]) => `| ${stage} | ${count} |`);
  return [
    `## Week of ${day(since)} to ${day(until)}`,
    "",
    "Pull requests that the implementer opened:",
    "",
    "| Measure | Count |",
    "| --- | --- |",
    `| Opened this week | ${report.opened} |`,
    `| Merged this week | ${report.merged} |`,
    `| Closed without a merge this week | ${report.closedUnmerged} |`,
    `| Open and waiting for a person (needs human) | ${report.needsHuman} |`,
    `| Open with a one-way door | ${report.oneWay} |`,
    "",
    "Open issues by stage:",
    "",
    ...(stageRows.length === 0 ? ["No open issue is in a factory stage."] : ["| Stage | Issues |", "| --- | --- |", ...stageRows]),
    "",
    "Marks on open issues:",
    "",
    `- Candidates waiting for triage: ${report.openCandidates}`,
    `- Waiting for a usage limit to reset: ${report.waiting}`,
    `- Specs that drifted: ${report.drifted}`,
  ].join("\n");
}
