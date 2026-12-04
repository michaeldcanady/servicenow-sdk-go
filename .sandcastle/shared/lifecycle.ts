// The factory lifecycle: every stage an issue or pull request passes through,
// and the one table that says which label edits each event makes.
//
// This module is pure. It reads label names and returns label edits. It never
// calls GitHub. Workflows run a role, report an event, and apply the edit that
// this module returns. Workflow YAML never names a label.
//
// The stage of an issue always derives from its labels (see stageOf). The
// tests prove that applying any row's edit to a representative label set
// produces a set whose stage equals the row's `to` stage.

import { LABELS } from "./labels.ts";

// ---------------------------------------------------------------------------
// Issues
// ---------------------------------------------------------------------------

export const STAGES = [
  "Untracked", // No status label. A human filed it, or the factory finished with it.
  "NeedsSpec", // Carries the spec label: the specifier should expand it.
  "Respeccing", // Carries the spec and recovered labels: one retry remains.
  "Specced", // Carries only the candidate label: a spec exists and no human has queued it.
  "Queued", // Carries the implement label: waiting for the implementer.
  "InProgress", // Carries the in-progress label: the implementer is working.
  "Recovering", // Carries the implement and recovered labels: one retry remains.
  "Retrying", // Carries the in-progress and recovered labels: the retry attempt.
  "PrOpen", // Carries the pr-open label: a pull request exists.
  "Blocked", // Carries the blocked label: a human decides what happens next.
] as const;
export type Stage = (typeof STAGES)[number];

export type Actor = "human" | "specifier" | "implementer" | "system";

/** Each issue event and the actor that may report it. */
export const EVENT_ACTOR = {
  "human-requests-spec": "human",
  "human-queues": "human",
  "spec-finished": "specifier",
  "spec-failed": "specifier",
  picked: "implementer",
  "pr-opened": "implementer",
  "run-failed": "implementer",
  stopped: "system",
  "limit-hit": "system",
  "limit-cleared": "system",
  "pr-merged": "system",
  "pr-closed": "system",
} as const satisfies Record<string, Actor>;
export type IssueEvent = keyof typeof EVENT_ACTOR;

export interface Edit {
  readonly add: readonly string[];
  readonly remove: readonly string[];
}

export interface Row extends Edit {
  readonly from: Stage;
  readonly event: IssueEvent;
  readonly to: Stage;
}

const L = LABELS;

/** Builds one row per source stage. The target "same" keeps each source stage. */
function rows(
  from: Stage | readonly Stage[],
  event: IssueEvent,
  to: Stage | "same",
  add: readonly string[],
  remove: readonly string[],
): Row[] {
  const sources = typeof from === "string" ? [from] : from;
  return sources.map((source) => ({ from: source, event, to: to === "same" ? source : to, add, remove }));
}

/**
 * The only place that decides which labels change. A usage limit never costs
 * an attempt: `limit-hit` keeps the stage, or returns a running issue to the
 * queue, and adds the `waiting` mark. The queue skips waiting issues.
 */
export const TABLE: readonly Row[] = [
  // A human asks for a spec, or queues an issue for the implementer.
  ...rows(["Untracked", "Specced", "Blocked"], "human-requests-spec", "NeedsSpec", [L.spec], [L.blocked, L.recovered, L.drifted]),
  ...rows(["Untracked", "Specced", "Blocked"], "human-queues", "Queued", [L.implement], [L.blocked, L.recovered, L.spec, L.drifted]),

  // The specifier finishes or fails. One retry, then a human decides.
  ...rows(["NeedsSpec", "Respeccing"], "spec-finished", "Specced", [L.candidate], [L.spec, L.recovered, L.waiting, L.drifted]),
  ...rows("NeedsSpec", "spec-failed", "Respeccing", [L.recovered], []),
  ...rows("Respeccing", "spec-failed", "Blocked", [L.blocked], [L.spec, L.recovered]),

  // The implementer picks an issue, opens a pull request, or fails. One retry.
  ...rows("Queued", "picked", "InProgress", [L.inProgress], [L.implement]),
  ...rows("Recovering", "picked", "Retrying", [L.inProgress], [L.implement]),
  ...rows(["InProgress", "Retrying"], "pr-opened", "PrOpen", [L.prOpen], [L.inProgress, L.recovered]),
  ...rows("InProgress", "run-failed", "Recovering", [L.recovered, L.implement], [L.inProgress]),
  ...rows("Retrying", "run-failed", "Blocked", [L.blocked], [L.inProgress, L.recovered]),

  // The agent stops on purpose: a stale spec, a protected path, a breaking change.
  ...rows(
    ["NeedsSpec", "Respeccing", "Queued", "InProgress", "Recovering", "Retrying"],
    "stopped",
    "Blocked",
    [L.blocked],
    [L.spec, L.implement, L.inProgress, L.recovered, L.waiting],
  ),

  // The pull request ends.
  ...rows("PrOpen", "pr-merged", "Untracked", [], [L.prOpen, L.candidate]),
  ...rows("PrOpen", "pr-closed", "Blocked", [L.blocked], [L.prOpen]),

  // A usage limit spends no attempt.
  ...rows("InProgress", "limit-hit", "Queued", [L.implement, L.waiting], [L.inProgress]),
  ...rows("Retrying", "limit-hit", "Recovering", [L.implement, L.waiting], [L.inProgress]),
  ...rows(["NeedsSpec", "Respeccing", "Queued", "Recovering"], "limit-hit", "same", [L.waiting], []),
  ...rows(STAGES, "limit-cleared", "same", [], [L.waiting]),
];

export interface Planned {
  readonly from: Stage;
  readonly to: Stage;
  readonly edit: Edit;
}

/** Returns the row for `event` at `stage`, or undefined when the event is illegal there. */
export function transition(stage: Stage, event: IssueEvent): Row | undefined {
  return TABLE.find((row) => row.from === stage && row.event === event);
}

/**
 * Plans the label edit for `event` on an issue that carries `labels`. The edit
 * adds only labels that are missing and removes only labels that are present.
 * Returns undefined when the event is illegal at the issue's current stage.
 */
export function plan(labels: readonly string[], event: IssueEvent): Planned | undefined {
  const from = stageOf(labels);
  const row = transition(from, event);
  if (row === undefined) {
    return undefined;
  }
  return {
    from,
    to: row.to,
    edit: {
      add: row.add.filter((name) => !labels.includes(name)),
      remove: row.remove.filter((name) => labels.includes(name)),
    },
  };
}

/** Returns the issue's stage. The first matching rule wins. */
export function stageOf(labels: readonly string[]): Stage {
  const has = (name: string): boolean => labels.includes(name);
  if (has(L.blocked)) return "Blocked";
  if (has(L.prOpen)) return "PrOpen";
  if (has(L.inProgress)) return has(L.recovered) ? "Retrying" : "InProgress";
  if (has(L.implement)) return has(L.recovered) ? "Recovering" : "Queued";
  if (has(L.spec)) return has(L.recovered) ? "Respeccing" : "NeedsSpec";
  if (has(L.candidate)) return "Specced";
  return "Untracked";
}

/** Returns the `gh issue edit` arguments for `edit`, or an empty list when it changes nothing. */
export function editArgs(edit: Edit): string[] {
  return [...edit.add.flatMap((name) => ["--add-label", name]), ...edit.remove.flatMap((name) => ["--remove-label", name])];
}

// ---------------------------------------------------------------------------
// Flows
// ---------------------------------------------------------------------------

export const FLOWS = ["spec", "implement"] as const;
export type Flow = (typeof FLOWS)[number];

/** The label whose addition starts each flow. */
export const FLOW_TRIGGER: Record<Flow, string> = {
  spec: L.spec,
  implement: L.implement,
};

/**
 * Reports whether a workflow event starts `flow`. A flow starts when someone
 * adds its label, or from a manual dispatch. The factory dispatches a flow
 * itself to retry, because a label edit made with the default workflow token
 * doesn't trigger a workflow.
 */
export function startsFlow(flow: Flow, eventName: string, eventLabel: string | undefined): boolean {
  if (eventName === "issues") {
    return eventLabel === FLOW_TRIGGER[flow];
  }
  return eventName === "workflow_dispatch";
}

/** Reports whether the queue may pick an issue: Queued or Recovering, and neither waiting nor drifted. */
export function isPickable(labels: readonly string[]): boolean {
  const stage = stageOf(labels);
  return (stage === "Queued" || stage === "Recovering") && !labels.includes(L.waiting) && !labels.includes(L.drifted);
}

// ---------------------------------------------------------------------------
// Pull requests
// ---------------------------------------------------------------------------

export const PR_STAGES = ["Open", "Reviewed", "Addressing1", "Addressing2", "NeedsHuman", "Merged", "Closed"] as const;
export type PrStage = (typeof PR_STAGES)[number];

/** The addresser gets this many rounds on a pull request. */
export const MAX_ADDRESS_ROUNDS = 2;

export type Door = "one-way" | "two-way";

export interface PrFacts {
  readonly labels: readonly string[];
  /** The number of address rounds already pushed. */
  readonly addressRounds: number;
  readonly merged: boolean;
  readonly closed: boolean;
}

/** Returns the pull request's stage. The first matching rule wins. */
export function prStageOf(facts: PrFacts): PrStage {
  if (facts.merged) return "Merged";
  if (facts.closed) return "Closed";
  if (facts.labels.includes(L.needsHuman)) return "NeedsHuman";
  if (facts.addressRounds >= MAX_ADDRESS_ROUNDS) return "Addressing2";
  if (facts.addressRounds === 1) return "Addressing1";
  if (facts.labels.includes(L.doorOneWay) || facts.labels.includes(L.doorTwoWay)) return "Reviewed";
  return "Open";
}

/** Returns the label edit that a review makes: set the door, and set or clear the human-review mark. */
export function reviewEdit(labels: readonly string[], door: Door, humanReview: boolean): Edit {
  const wanted = door === "one-way" ? L.doorOneWay : L.doorTwoWay;
  const other = door === "one-way" ? L.doorTwoWay : L.doorOneWay;
  const add: string[] = [];
  const remove: string[] = [];
  if (!labels.includes(wanted)) add.push(wanted);
  if (labels.includes(other)) remove.push(other);
  if (humanReview && !labels.includes(L.humanReview)) add.push(L.humanReview);
  if (!humanReview && labels.includes(L.humanReview)) remove.push(L.humanReview);
  return { add, remove };
}

/** Returns the edit that hands a pull request to a human. */
export function needsHumanEdit(labels: readonly string[]): Edit {
  return { add: labels.includes(L.needsHuman) ? [] : [L.needsHuman], remove: [] };
}

/**
 * Decides what happens after a review. A one-way door never gets automatic
 * fixes, and a pull request that spent its rounds goes to a human.
 */
export function addressDecision(door: Door, addressRounds: number): "address" | "needs-human" {
  if (door === "one-way" || addressRounds >= MAX_ADDRESS_ROUNDS) {
    return "needs-human";
  }
  return "address";
}

/** Returns the edit that marks a spec as drifted, or an empty edit when it already is. */
export function driftEdit(labels: readonly string[]): Edit {
  return { add: labels.includes(L.drifted) ? [] : [L.drifted], remove: [] };
}
