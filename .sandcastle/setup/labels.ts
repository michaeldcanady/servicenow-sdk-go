// Creates every factory label that the repository lacks. The setup wizard runs it.

import { isMain } from "../shared/env.ts";
import { ensureLabels } from "../shared/ensure-labels.ts";
import { LABELS } from "../shared/labels.ts";

if (isMain(import.meta.url)) {
  await ensureLabels(Object.values(LABELS));
  console.log(`Checked ${Object.values(LABELS).length} factory labels.`);
}
