import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "./labels.ts";
import {
  EVENT_ACTOR,
  MAX_ADDRESS_ROUNDS,
  STAGES,
  TABLE,
  addressDecision,
  driftEdit,
  editArgs,
  isPickable,
  needsHumanEdit,
  plan,
  prStageOf,
  reviewEdit,
  stageOf,
  startsFlow,
  transition,
  type Edit,
  type IssueEvent,
  type Stage,
} from "./lifecycle.ts";

const L = LABELS;

/** A representative label set for each stage. */
const BASE: Record<Stage, string[]> = {
  Untracked: [],
  NeedsSpec: [L.spec],
  Respeccing: [L.spec, L.recovered],
  Specced: [L.candidate],
  Queued: [L.implement],
  InProgress: [L.inProgress],
  Recovering: [L.implement, L.recovered],
  Retrying: [L.inProgress, L.recovered],
  PrOpen: [L.prOpen],
  Blocked: [L.blocked],
};

function apply(labels: readonly string[], edit: Edit): string[] {
  return [...labels.filter((name) => !edit.remove.includes(name)), ...edit.add];
}

describe("stageOf", () => {
  it("maps each representative label set to its stage", () => {
    for (const stage of STAGES) {
      assert.equal(stageOf(BASE[stage]), stage);
    }
  });

  it("ignores marks that sit alongside a status label", () => {
    for (const stage of STAGES) {
      if (stage === "Untracked" || stage === "Specced") continue;
      assert.equal(stageOf([...BASE[stage], L.candidate, L.waiting]), stage, stage);
    }
  });

  it("ranks blocked above every other status", () => {
    assert.equal(stageOf([L.blocked, L.implement, L.inProgress, L.prOpen]), "Blocked");
  });

  it("ignores labels the factory does not own", () => {
    assert.equal(stageOf(["status: reviewed", "type: bug"]), "Untracked");
  });
});

describe("TABLE", () => {
  it("has one row for each stage and event pair", () => {
    const seen = new Set<string>();
    for (const row of TABLE) {
      const key = `${row.from}/${row.event}`;
      assert.equal(seen.has(key), false, `duplicate row ${key}`);
      seen.add(key);
    }
  });

  it("never adds and removes the same label", () => {
    for (const row of TABLE) {
      const overlap = row.add.filter((name) => row.remove.includes(name));
      assert.deepEqual(overlap, [], `${row.from}/${row.event}`);
    }
  });

  it("uses only factory labels", () => {
    const known = new Set<string>(Object.values(LABELS));
    for (const row of TABLE) {
      for (const name of [...row.add, ...row.remove]) {
        assert.ok(known.has(name), `${row.from}/${row.event} uses unknown label ${name}`);
      }
    }
  });

  it("gives every event at least one row", () => {
    for (const event of Object.keys(EVENT_ACTOR) as IssueEvent[]) {
      assert.ok(
        TABLE.some((row) => row.event === event),
        event,
      );
    }
  });

  it("produces the target stage when a row's edit applies to its source stage", () => {
    for (const row of TABLE) {
      const labels = BASE[row.from];
      const after = apply(labels, {
        add: row.add.filter((name) => !labels.includes(name)),
        remove: row.remove,
      });
      assert.equal(stageOf(after), row.to, `${row.from} + ${row.event}`);
    }
  });

  it("produces the target stage when the issue also carries marks", () => {
    for (const row of TABLE) {
      if (row.from === "Untracked" || row.from === "Specced" || row.to === "Untracked") continue;
      const labels = [...BASE[row.from], L.candidate];
      const after = apply(labels, {
        add: row.add.filter((name) => !labels.includes(name)),
        remove: row.remove,
      });
      assert.equal(stageOf(after), row.to, `${row.from} + ${row.event} with a candidate mark`);
    }
  });
});

describe("transition and plan", () => {
  it("rejects an event that is illegal at the stage", () => {
    assert.equal(transition("Untracked", "picked"), undefined);
    assert.equal(plan([], "pr-opened"), undefined);
    assert.equal(plan([L.prOpen], "picked"), undefined);
  });

  it("adds only missing labels and removes only present labels", () => {
    const planned = plan([L.implement, L.candidate], "picked");
    assert.ok(planned);
    assert.deepEqual(planned.edit, { add: [L.inProgress], remove: [L.implement] });
    assert.equal(planned.from, "Queued");
    assert.equal(planned.to, "InProgress");
  });

  it("walks the happy path from an untracked issue to a merge", () => {
    const events: IssueEvent[] = ["human-requests-spec", "spec-finished", "human-queues", "picked", "pr-opened", "pr-merged"];
    const expected: Stage[] = ["NeedsSpec", "Specced", "Queued", "InProgress", "PrOpen", "Untracked"];
    let labels: string[] = [];
    events.forEach((event, index) => {
      const planned = plan(labels, event);
      assert.ok(planned, event);
      labels = apply(labels, planned.edit);
      assert.equal(stageOf(labels), expected[index], event);
    });
    assert.deepEqual(labels, []);
  });

  it("gives the implementer one retry and then blocks", () => {
    let labels: string[] = [L.implement];
    const steps: [IssueEvent, Stage][] = [
      ["picked", "InProgress"],
      ["run-failed", "Recovering"],
      ["picked", "Retrying"],
      ["run-failed", "Blocked"],
    ];
    for (const [event, stage] of steps) {
      const planned = plan(labels, event);
      assert.ok(planned, event);
      labels = apply(labels, planned.edit);
      assert.equal(stageOf(labels), stage, event);
    }
    assert.deepEqual(labels, [L.blocked]);
  });

  it("gives the specifier one retry and then blocks", () => {
    let labels: string[] = [L.spec];
    for (const [event, stage] of [
      ["spec-failed", "Respeccing"],
      ["spec-failed", "Blocked"],
    ] as const) {
      const planned = plan(labels, event);
      assert.ok(planned, event);
      labels = apply(labels, planned.edit);
      assert.equal(stageOf(labels), stage, event);
    }
  });

  it("lets a human requeue a blocked issue and clears the failure marks", () => {
    const planned = plan([L.blocked, L.recovered, L.candidate], "human-queues");
    assert.ok(planned);
    assert.deepEqual(planned.edit, { add: [L.implement], remove: [L.blocked, L.recovered] });
  });

  it("does not let a spec go straight to the implementer from an agent", () => {
    // Only a human queues. Finishing a spec leaves the issue Specced.
    const planned = plan([L.spec], "spec-finished");
    assert.ok(planned);
    assert.equal(planned.to, "Specced");
    assert.equal(EVENT_ACTOR["human-queues"], "human");
  });

  it("stops an issue from any working stage", () => {
    for (const stage of ["NeedsSpec", "Respeccing", "Queued", "InProgress", "Recovering", "Retrying"] as const) {
      const planned = plan(BASE[stage], "stopped");
      assert.ok(planned, stage);
      assert.equal(planned.to, "Blocked");
      assert.equal(stageOf(apply(BASE[stage], planned.edit)), "Blocked");
    }
  });

  it("spends no attempt on a usage limit", () => {
    const running = plan([L.inProgress], "limit-hit");
    assert.ok(running);
    const requeued = apply([L.inProgress], running.edit);
    assert.equal(stageOf(requeued), "Queued");
    assert.ok(requeued.includes(L.waiting));
    assert.equal(requeued.includes(L.recovered), false);

    const retrying = plan([L.inProgress, L.recovered], "limit-hit");
    assert.ok(retrying);
    assert.equal(stageOf(apply([L.inProgress, L.recovered], retrying.edit)), "Recovering");
  });

  it("clears the waiting mark without changing the stage", () => {
    const planned = plan([L.implement, L.waiting], "limit-cleared");
    assert.ok(planned);
    assert.equal(planned.to, "Queued");
    assert.deepEqual(planned.edit, { add: [], remove: [L.waiting] });
  });
});

describe("isPickable", () => {
  it("picks queued and recovering issues", () => {
    assert.equal(isPickable([L.implement]), true);
    assert.equal(isPickable([L.implement, L.recovered]), true);
  });

  it("skips waiting issues and issues in any other stage", () => {
    assert.equal(isPickable([L.implement, L.waiting]), false);
    assert.equal(isPickable([L.candidate]), false);
    assert.equal(isPickable([L.blocked, L.implement]), false);
    assert.equal(isPickable([L.implement, L.drifted]), false);
    assert.equal(isPickable([]), false);
  });
});

describe("editArgs", () => {
  it("renders gh issue edit arguments", () => {
    assert.deepEqual(editArgs({ add: ["a: b"], remove: ["c: d", "e: f"] }), [
      "--add-label",
      "a: b",
      "--remove-label",
      "c: d",
      "--remove-label",
      "e: f",
    ]);
  });

  it("renders nothing for an empty edit", () => {
    assert.deepEqual(editArgs({ add: [], remove: [] }), []);
  });
});

describe("startsFlow", () => {
  it("starts a flow from its own label only", () => {
    assert.equal(startsFlow("spec", "issues", L.spec), true);
    assert.equal(startsFlow("spec", "issues", L.implement), false);
    assert.equal(startsFlow("implement", "issues", L.implement), true);
    assert.equal(startsFlow("implement", "issues", L.spec), false);
  });

  it("starts either flow from a manual dispatch, which the factory uses to retry", () => {
    assert.equal(startsFlow("spec", "workflow_dispatch", undefined), true);
    assert.equal(startsFlow("implement", "workflow_dispatch", undefined), true);
  });

  it("ignores every other event", () => {
    assert.equal(startsFlow("implement", "push", undefined), false);
    assert.equal(startsFlow("spec", "pull_request", undefined), false);
  });
});

describe("prStageOf", () => {
  const open = { labels: [], addressRounds: 0, merged: false, closed: false };

  it("starts Open and becomes Reviewed once a door label exists", () => {
    assert.equal(prStageOf(open), "Open");
    assert.equal(prStageOf({ ...open, labels: [L.doorTwoWay] }), "Reviewed");
    assert.equal(prStageOf({ ...open, labels: [L.doorOneWay] }), "Reviewed");
  });

  it("counts address rounds", () => {
    assert.equal(prStageOf({ ...open, labels: [L.doorTwoWay], addressRounds: 1 }), "Addressing1");
    assert.equal(prStageOf({ ...open, labels: [L.doorTwoWay], addressRounds: 2 }), "Addressing2");
  });

  it("ranks needs-human, closed, and merged above the rest", () => {
    assert.equal(prStageOf({ ...open, labels: [L.needsHuman], addressRounds: 2 }), "NeedsHuman");
    assert.equal(prStageOf({ ...open, labels: [L.needsHuman], closed: true }), "Closed");
    assert.equal(prStageOf({ ...open, merged: true, closed: true }), "Merged");
  });
});

describe("reviewEdit", () => {
  it("sets the door and swaps the opposite one", () => {
    assert.deepEqual(reviewEdit([L.doorTwoWay], "one-way", true), {
      add: [L.doorOneWay, L.humanReview],
      remove: [L.doorTwoWay],
    });
  });

  it("changes nothing when the labels already match", () => {
    assert.deepEqual(reviewEdit([L.doorTwoWay], "two-way", false), { add: [], remove: [] });
  });

  it("clears the human-review mark when the pull request no longer needs it", () => {
    assert.deepEqual(reviewEdit([L.doorTwoWay, L.humanReview], "two-way", false), { add: [], remove: [L.humanReview] });
  });
});

describe("needsHumanEdit", () => {
  it("adds the mark once", () => {
    assert.deepEqual(needsHumanEdit([]), { add: [L.needsHuman], remove: [] });
    assert.deepEqual(needsHumanEdit([L.needsHuman]), { add: [], remove: [] });
  });
});

describe("addressDecision", () => {
  it("addresses a two-way door until the rounds are spent", () => {
    assert.equal(addressDecision("two-way", 0), "address");
    assert.equal(addressDecision("two-way", MAX_ADDRESS_ROUNDS - 1), "address");
    assert.equal(addressDecision("two-way", MAX_ADDRESS_ROUNDS), "needs-human");
  });

  it("never addresses a one-way door automatically", () => {
    assert.equal(addressDecision("one-way", 0), "needs-human");
  });
});

describe("driftEdit", () => {
  it("marks a spec once", () => {
    assert.deepEqual(driftEdit([L.candidate]), { add: [L.drifted], remove: [] });
    assert.deepEqual(driftEdit([L.candidate, L.drifted]), { add: [], remove: [] });
  });

  it("is cleared by a new spec, a queue request, or a finished spec", () => {
    for (const event of ["human-requests-spec", "human-queues"] as const) {
      const planned = plan([L.candidate, L.drifted], event);
      assert.ok(planned, event);
      assert.ok(planned.edit.remove.includes(L.drifted), event);
    }
    const finished = plan([L.spec, L.drifted], "spec-finished");
    assert.ok(finished);
    assert.ok(finished.edit.remove.includes(L.drifted));
  });
});

describe("stopped", () => {
  it("clears the waiting mark, so a stopped issue leaves the resume sweep", () => {
    for (const stage of ["NeedsSpec", "Queued", "InProgress", "Recovering"] as const) {
      const labels = [...BASE[stage], L.waiting];
      const planned = plan(labels, "stopped");
      assert.ok(planned, stage);
      assert.equal(stageOf(apply(labels, planned.edit)), "Blocked");
      assert.equal(apply(labels, planned.edit).includes(L.waiting), false, stage);
    }
  });
});
