// Starts another implement run when issues are still queued. A run started by
// the default workflow token doesn't trigger by label, so the factory
// dispatches the workflow itself.

import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { listIssues } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { pickable } from "./queue.ts";

if (isMain(import.meta.url)) {
  const queued = pickable(await listIssues(LABELS.implement));
  setOutput("queued", String(queued.length));
  if (queued.length > 0) {
    await gh(["workflow", "run", requireEnv("WORKFLOW_FILE"), "--ref", "main"]);
  }
}
