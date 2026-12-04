// Finds which lines of a unified diff a review comment may attach to. GitHub
// accepts an inline comment only on a line that appears in the diff, so the
// reviewer's findings on other lines go into the review body instead.

/** Maps each changed file to the new-file line numbers that the diff shows. */
export function visibleLines(patch: string): Map<string, Set<number>> {
  const files = new Map<string, Set<number>>();
  let current: Set<number> | undefined;
  let line = 0;
  for (const text of patch.split("\n")) {
    const header = /^\+\+\+ (?:b\/(.+)|\/dev\/null)$/.exec(text);
    if (header !== null) {
      current = header[1] === undefined ? undefined : new Set<number>();
      if (header[1] !== undefined && current !== undefined) {
        files.set(header[1], current);
      }
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (hunk !== null) {
      line = Number(hunk[1]);
      continue;
    }
    if (current === undefined || text.startsWith("\\") || text.startsWith("---") || text.startsWith("diff ")) {
      continue;
    }
    if (text.startsWith("+") || text.startsWith(" ")) {
      current.add(line);
      line += 1;
    }
    // A line that starts with "-" exists only in the old file, so it has no new line number.
  }
  return files;
}

/** Returns the paths that the diff changes. */
export function changedFiles(patch: string): string[] {
  return [...visibleLines(patch).keys()];
}
