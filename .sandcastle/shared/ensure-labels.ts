// Creates a factory label that the repository doesn't have yet. A label edit
// fails when the label is missing, so a run that adds a label first calls this.
// The setup wizard creates the whole set, and this is the fallback.

import { gh } from "./gh.ts";
import { LABEL_DEFINITIONS } from "./labels.ts";

/** Returns the definitions for the factory labels in `names`. Other labels have none. */
export function definitionsFor(names: readonly string[]) {
  return LABEL_DEFINITIONS.filter((definition) => names.includes(definition.name));
}

/** Creates each factory label in `names`, and leaves an existing label as it is. */
export async function ensureLabels(names: readonly string[]): Promise<void> {
  for (const definition of definitionsFor(names)) {
    await gh(["label", "create", definition.name, "--color", definition.color, "--description", definition.description], { allowFailure: true });
  }
}
