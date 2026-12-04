// Prints each human-review path that .github/CODEOWNERS gives no rule of its
// own, one per line. Exits with status 2 if the list of paths is empty.

import { readFileSync } from "node:fs";

import { hasOwnRule, ownerRules } from "../shared/codeowners.ts";
import { HUMAN_REVIEW_PATHS } from "../shared/protected.ts";

const entries: readonly string[] = HUMAN_REVIEW_PATHS;
if (entries.length === 0) {
  console.error("HUMAN_REVIEW_PATHS is empty, so there is nothing to check.");
  process.exit(2);
}

const rules = ownerRules(readFileSync(".github/CODEOWNERS", "utf8"));
for (const entry of entries) {
  if (!hasOwnRule(rules, entry)) console.log(entry);
}
