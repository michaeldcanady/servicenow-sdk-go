// Runs when the agent job itself fails or is cancelled, so no result file
// exists. It reports a failed run, which gives the issue its one retry.

import { isMain, requireEnv } from "../shared/env.ts";
import { applyEvent, comment } from "../shared/issue.ts";

if (isMain(import.meta.url)) {
  const number = Number(requireEnv("ISSUE_NUMBER"));
  const planned = await applyEvent(number, "run-failed");
  const next = planned.to === "Recovering" ? "The factory retries once." : "A human must decide what happens next.";
  await comment(number, `The workflow run stopped before the implementer finished. ${next}\n\nRun: ${requireEnv("RUN_URL")}`);
}
