// Reads the output of `apidiff -m OLD NEW`. The tool prints an
// "Incompatible changes:" section and a "Compatible changes:" section, and each
// change is a line that starts with "- ". It exits 0 whether or not the APIs
// differ, so the output is the only signal.

export interface ApiChanges {
  readonly incompatible: readonly string[];
  readonly compatible: readonly string[];
}

/** Returns the changes that `output` lists. Unknown lines are ignored. */
export function parseApidiff(output: string): ApiChanges {
  const incompatible: string[] = [];
  const compatible: string[] = [];
  let section: string[] | undefined;
  for (const raw of output.split("\n")) {
    const line = raw.trim();
    if (line === "Incompatible changes:") {
      section = incompatible;
    } else if (line === "Compatible changes:") {
      section = compatible;
    } else if (line.startsWith("- ")) {
      // With -incompatible, the tool omits the heading, so a bare list is incompatible.
      (section ?? incompatible).push(line.slice(2).trim());
    }
  }
  return { incompatible, compatible };
}

/** Returns every change, because an addition to the exported API is also a commitment. */
export function allChanges(changes: ApiChanges): string[] {
  return [...changes.incompatible, ...changes.compatible];
}

/** Returns the module path from the first `module` line of a go.mod file. */
export function modulePathOf(goMod: string): string {
  const match = /^module\s+(\S+)\s*$/m.exec(goMod);
  if (match?.[1] === undefined) {
    throw new Error("go.mod has no module line");
  }
  return match[1].replace(/^"|"$/g, "");
}
