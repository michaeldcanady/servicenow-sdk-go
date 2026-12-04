// What happens after the specifier runs: write the spec to the issue, or record
// the failure and retry once. Both the apply job and the crash handler call it.

import { gh } from "../shared/gh.ts";
import { applyEvent, comment, setBody } from "../shared/issue.ts";
import { composeBody, originalNoteOf } from "./spec-output.ts";

/** Writes the spec into the issue body, keeps the original note, and moves the issue to Specced. */
export async function finishSpec(number: number, currentBody: string, spec: string, base?: string): Promise<void> {
  await setBody(number, composeBody(spec, originalNoteOf(currentBody), base));
  await applyEvent(number, "spec-finished");
  await comment(number, "The specifier wrote a spec into this issue. Review it. To start the implementer, add the implement label.");
}

/**
 * Records a failed spec run. The first failure retries once through a manual
 * dispatch, because a label edit with the default token starts no workflow.
 * The second failure blocks the issue for a human.
 */
export async function failSpec(number: number, reasons: readonly string[], workflowFile: string): Promise<void> {
  const planned = await applyEvent(number, "spec-failed");
  const list = reasons.map((reason) => `- ${reason}`).join("\n");
  if (planned.to === "Respeccing") {
    await comment(number, `The specifier failed, so the factory retries once.\n\n${list}`);
    await gh(["workflow", "run", workflowFile, "--ref", "main", "-f", `issue=${number}`]);
    return;
  }
  await comment(number, `The specifier failed twice, so a human must decide what happens next.\n\n${list}`);
}
