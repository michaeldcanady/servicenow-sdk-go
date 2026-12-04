// Runs when the spec job itself fails or is cancelled, so no result file exists.

import { isMain, requireEnv } from "../shared/env.ts";
import { failSpec } from "./finish.ts";

if (isMain(import.meta.url)) {
  const number = Number(requireEnv("ISSUE_NUMBER"));
  await failSpec(number, [`The workflow run stopped before the specifier finished: ${requireEnv("RUN_URL")}`], requireEnv("WORKFLOW_FILE"));
}
