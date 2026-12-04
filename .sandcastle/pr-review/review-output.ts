// The shape of the reviewer's output. The runtime validates it against this
// schema and asks the agent once to fix a malformed answer.

import { z } from "zod";

export const SEVERITIES = ["must", "should", "nit"] as const;

const StandardsFinding = z.object({
  file: z.string().min(1),
  line: z.number().int().positive(),
  severity: z.enum(SEVERITIES),
  /** What is wrong and how to fix it, in one or two sentences. */
  body: z.string().min(1),
  /** The documented standard, or the smell name, that the finding cites. */
  rule: z.string().min(1),
});

const SpecFinding = z.object({
  kind: z.enum(["missing", "scope-creep", "wrong"]),
  /** What the spec asked for, quoted, and how the change differs. */
  body: z.string().min(1),
  file: z.string().min(1).optional(),
  line: z.number().int().positive().optional(),
});

export const ReviewSchema = z.object({
  /** At most three sentences. */
  summary: z.string().min(1),
  door: z.object({ kind: z.enum(["one-way", "two-way"]), reason: z.string() }),
  standards: z.array(StandardsFinding),
  spec: z.array(SpecFinding),
  /** Where the spec came from, such as "issue #12", or "none". */
  specSource: z.string().min(1),
});

export type Review = z.infer<typeof ReviewSchema>;
export type StandardsFinding = z.infer<typeof StandardsFinding>;
export type SpecFinding = z.infer<typeof SpecFinding>;
