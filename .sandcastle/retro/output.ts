// The retrospector's output: at most two changes to the agents' environment.

import { z } from "zod";
import { LABELS, typeLabel } from "../shared/labels.ts";

export const MAX_RETRO_ISSUES = 2;

export const CATEGORIES = ["navigation", "automated check", "coding standard", "steering file", "tool economy", "no-op", "information access"] as const;

const Finding = z.object({
  title: z.string().min(8).max(100),
  category: z.enum(CATEGORIES),
  /** What happened in the run, with the pull request or review that shows it. */
  evidence: z.string().min(1),
  /** The environment change to make. */
  change: z.string().min(1),
});

export const RetroSchema = z.object({ findings: z.array(Finding).max(MAX_RETRO_ISSUES) });
export type Retro = z.infer<typeof RetroSchema>;
export type Finding = z.infer<typeof Finding>;

/** Returns the labels for a retrospective issue. Each one is a note, so a person decides what to do. */
export function labelsFor(): string[] {
  return [LABELS.retro, LABELS.candidate, typeLabel("devops")];
}

export function findingBody(finding: Finding, pr: number): string {
  return [
    `A retrospective on #${pr} suggests a change to the agents' environment.`,
    `## Category\n\n${finding.category}`,
    `## Evidence\n\n${finding.evidence.trim()}`,
    `## Suggested change\n\n${finding.change.trim()}`,
    "---",
    "The factory filed this issue after a merge. It is a note, not a spec. To get a spec, add the spec label. To drop the idea, close this issue.",
  ].join("\n\n");
}
