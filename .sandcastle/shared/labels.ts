// Every label the factory reads or writes, defined once.
//
// Spelling follows the repository convention "namespace: value", with a space
// after the colon (for example "status: new" and "type: bug").
//
// Only lifecycle.ts writes these labels. The guard in workflows.test.ts fails
// when any other file contains one of these names.

export const LABELS = {
  // Issue status. An issue carries at most one of these at a time.
  spec: "agent: spec",
  implement: "agent: implement",
  inProgress: "agent: in progress",
  prOpen: "agent: pr open",
  blocked: "agent: blocked",

  // Marks. These sit alongside a status label.
  candidate: "agent: candidate",
  recovered: "agent: recovered",
  waiting: "agent: waiting",
  needsHuman: "agent: needs human",
  humanReview: "agent: human review",
  retro: "agent: retro",
  drifted: "agent: drifted",

  // Pull request doors.
  doorOneWay: "door: one-way",
  doorTwoWay: "door: two-way",

  // How strongly a candidate is worth building.
  strengthStrong: "strength: strong",
  strengthExplore: "strength: explore",
} as const;

export type FactoryLabel = (typeof LABELS)[keyof typeof LABELS];

/** Returns the repository's type label, for example "type: bug". The factory reads and applies these but doesn't define them. */
export function typeLabel(type: string): string {
  return `type: ${type}`;
}

/** The labels the repository already defines and the factory only reads. */
export const PRIORITY_LABELS = [
  "priority: urgent",
  "priority: high",
  "priority: medium",
  "priority: low",
] as const;

export interface LabelDefinition {
  readonly name: FactoryLabel;
  readonly color: string;
  readonly description: string;
}

/** The colors and descriptions that `agent:setup` applies to the repository. */
export const LABEL_DEFINITIONS: readonly LabelDefinition[] = [
  { name: LABELS.spec, color: "c5def5", description: "Factory: the specifier should expand this issue into a spec" },
  { name: LABELS.implement, color: "1d76db", description: "Factory: queued for the implementer" },
  { name: LABELS.inProgress, color: "fbca04", description: "Factory: the implementer is working on this issue" },
  { name: LABELS.prOpen, color: "0e8a16", description: "Factory: a pull request is open for this issue" },
  { name: LABELS.blocked, color: "d93f0b", description: "Factory: stopped, and a human must decide what happens next" },
  { name: LABELS.candidate, color: "0e8a16", description: "Factory: filed by the nightly scan or a retrospective" },
  { name: LABELS.recovered, color: "fef2c0", description: "Factory: a previous attempt failed and the factory is retrying" },
  { name: LABELS.waiting, color: "fef2c0", description: "Factory: waiting for a usage limit to reset" },
  { name: LABELS.needsHuman, color: "d93f0b", description: "Factory: the address rounds are spent and a human must finish this pull request" },
  { name: LABELS.humanReview, color: "d93f0b", description: "Factory: touches a path that needs human review" },
  { name: LABELS.retro, color: "c5def5", description: "Factory: filed by a retrospective after a merge" },
  { name: LABELS.drifted, color: "fef2c0", description: "Factory: a merged change touched a file this spec lists" },
  { name: LABELS.doorOneWay, color: "b60205", description: "Factory: hard to reverse after release, so a human decides" },
  { name: LABELS.doorTwoWay, color: "0e8a16", description: "Factory: easy to reverse" },
  { name: LABELS.strengthStrong, color: "5319e7", description: "Factory: real friction, a real seam, and low risk" },
  { name: LABELS.strengthExplore, color: "5319e7", description: "Factory: plausible gain that needs a judgment call" },
];

/** Returns the rank of the highest priority label in `labels`. Lower sorts first. */
export function priorityRank(labels: readonly string[]): number {
  for (const [rank, name] of PRIORITY_LABELS.entries()) {
    if (labels.includes(name)) {
      return rank;
    }
  }
  return PRIORITY_LABELS.length;
}
