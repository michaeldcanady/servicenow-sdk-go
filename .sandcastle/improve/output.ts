// The improver's output: candidate issues, each a short note and not a spec.
// The specifier writes the spec after a person asks for one.

import { z } from "zod";
import { LABELS, typeLabel as typeLabelOf } from "../shared/labels.ts";
import { MAX_NEW_PER_NIGHT } from "./night.ts";

export const CANDIDATE_TYPES = ["refactor", "test", "documentation", "bug", "devops"] as const;
export type CandidateType = (typeof CANDIDATE_TYPES)[number];

const Candidate = z.object({
  title: z.string().min(8).max(100),
  type: z.enum(CANDIDATE_TYPES),
  strength: z.enum(["strong", "explore"]),
  /** Paths the change would touch. */
  files: z.array(z.string().min(1)).min(1).max(12),
  problem: z.string().min(1),
  direction: z.string().min(1),
  /** The ADR that this candidate contradicts, with the reason to reopen it. */
  adrConflict: z.string().optional(),
});

export const CandidatesSchema = z.object({ candidates: z.array(Candidate).max(MAX_NEW_PER_NIGHT) });
export type Candidates = z.infer<typeof CandidatesSchema>;
export type Candidate = z.infer<typeof Candidate>;

/** Returns the repository's type label for a candidate. */
export function typeLabel(type: CandidateType): string {
  return typeLabelOf(type);
}

export function strengthLabel(strength: Candidate["strength"]): string {
  return strength === "strong" ? LABELS.strengthStrong : LABELS.strengthExplore;
}

/** Returns the labels to put on a new candidate issue. */
export function labelsFor(candidate: Candidate): string[] {
  return [LABELS.candidate, strengthLabel(candidate.strength), typeLabel(candidate.type)];
}

/** Returns the issue body for a candidate. */
export function candidateBody(candidate: Candidate): string {
  const sections = [
    "## Problem",
    candidate.problem.trim(),
    "## Direction",
    candidate.direction.trim(),
    "## Files",
    candidate.files.map((file) => `- \`${file}\``).join("\n"),
  ];
  if (candidate.adrConflict !== undefined && candidate.adrConflict.trim() !== "") {
    sections.push("## ADR conflict", candidate.adrConflict.trim());
  }
  sections.push(
    "---",
    "The nightly scan filed this issue. It is a note, not a spec. To get a spec, add the spec label. To drop the idea, close this issue.",
  );
  return sections.join("\n\n");
}
