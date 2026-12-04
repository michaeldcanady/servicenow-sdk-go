// Checks the specifier's output before a script writes it to an issue. A bad
// spec costs an implementer run, so the checks are strict and each failure
// names the rule that broke.

export const REQUIRED_HEADINGS = [
  "Problem statement",
  "Solution",
  "User stories",
  "Implementation decisions",
  "Testing decisions",
  "Files",
  "Acceptance criteria",
  "Out of scope",
] as const;

const FINAL_CRITERION = "`mise run check` passes.";

function headingsIn(spec: string): string[] {
  return [...spec.matchAll(/^##\s+(.+?)\s*$/gm)].map((match) => (match[1] ?? "").toLowerCase());
}

/** Returns the text of one `##` section, without its heading, or undefined when absent. */
export function sectionOf(spec: string, heading: string): string | undefined {
  const pattern = new RegExp(`^##\\s+${heading}\\s*$`, "im");
  const start = pattern.exec(spec);
  if (start === null) {
    return undefined;
  }
  const rest = spec.slice(start.index + start[0].length);
  const next = /^##\s+/m.exec(rest);
  return (next === null ? rest : rest.slice(0, next.index)).trim();
}

/** Returns each rule that `spec` breaks. An empty list means the spec is usable. */
export function specProblems(spec: string): string[] {
  const problems: string[] = [];
  const present = headingsIn(spec);
  for (const heading of REQUIRED_HEADINGS) {
    if (!present.includes(heading.toLowerCase())) {
      problems.push(`missing the "## ${heading}" section`);
    }
  }

  const files = sectionOf(spec, "Files");
  if (files !== undefined && !/^\s*[-*]\s+\S/m.test(files)) {
    problems.push('the "## Files" section lists no paths');
  }

  const criteria = sectionOf(spec, "Acceptance criteria");
  if (criteria !== undefined) {
    const items = criteria.split("\n").filter((line) => /^\s*[-*]\s+\[[ xX]\]\s+\S/.test(line));
    if (items.length === 0) {
      problems.push('the "## Acceptance criteria" section has no checklist items');
    } else if (!(items.at(-1) ?? "").includes(FINAL_CRITERION)) {
      problems.push(`the last acceptance criterion must be "${FINAL_CRITERION}"`);
    }
  }

  if (/<\/?spec>/.test(spec)) {
    problems.push("the spec still contains a <spec> tag");
  }
  return problems;
}

/** Returns the issue body: the spec, then the original note under its own heading. */
export function composeBody(spec: string, originalNote: string): string {
  const note = originalNote.trim();
  const body = spec.trim();
  return note === "" ? body : `${body}\n\n## Original note\n\n${note}`;
}

/** Returns the original note from a body that composeBody wrote, or the whole body when it has none. */
export function originalNoteOf(body: string): string {
  const marker = /^##\s+Original note\s*$/im.exec(body);
  return marker === null ? body.trim() : body.slice(marker.index + marker[0].length).trim();
}
