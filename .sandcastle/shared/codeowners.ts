// Reads a CODEOWNERS file. The factory sends changes to some paths to human
// review, and branch protection can require an owner's approval only for paths
// that have their own rule. The fallback rule `*` matches everything, so it
// proves nothing, and these helpers ignore it.

export interface OwnerRule {
  /** The pattern without its leading slash, for example ".github/" or "VERSION". */
  readonly path: string;
  readonly owners: readonly string[];
}

/** Returns the rules in `source` that name a path and at least one owner. The `*` rule isn't one of them. */
export function ownerRules(source: string): OwnerRule[] {
  const rules: OwnerRule[] = [];
  for (const raw of source.split("\n")) {
    const line = raw.replace(/#.*$/, "").trim();
    if (line === "") continue;
    const [pattern, ...owners] = line.split(/\s+/);
    if (pattern === undefined || pattern === "*" || owners.length === 0) continue;
    rules.push({ path: pattern.replace(/^\//, ""), owners });
  }
  return rules;
}

/**
 * Reports whether a rule other than the fallback owns `entry`. An entry that
 * ends with "/" is a directory, and any other entry is one file name.
 */
export function hasOwnRule(rules: readonly OwnerRule[], entry: string): boolean {
  return rules.some((rule) => {
    if (rule.path === entry) return true;
    const directory = rule.path.endsWith("/") ? rule.path : `${rule.path}/`;
    return entry.startsWith(directory);
  });
}
