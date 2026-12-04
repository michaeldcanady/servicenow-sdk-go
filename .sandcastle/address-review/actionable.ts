// Chooses the findings that the addresser works on. A nit is advice, not a
// request, so the addresser leaves nits for a person.

import type { Review } from "../pr-review/review-output.ts";

export interface Actionable {
  readonly location: string;
  readonly text: string;
}

export function actionableFindings(review: Review): Actionable[] {
  const standards = review.standards
    .filter((finding) => finding.severity !== "nit")
    .map((finding) => ({ location: `${finding.file}:${finding.line}`, text: `${finding.severity}: ${finding.body} (${finding.rule})` }));
  const spec = review.spec.map((finding) => ({
    location: finding.file !== undefined && finding.line !== undefined ? `${finding.file}:${finding.line}` : "the whole change",
    text: `${finding.kind}: ${finding.body}`,
  }));
  return [...standards, ...spec];
}

/** Formats findings as a numbered list for the addresser's prompt. */
export function formatFindings(findings: readonly Actionable[]): string {
  return findings.map((finding, index) => `${index + 1}. ${finding.location} - ${finding.text}`).join("\n");
}
