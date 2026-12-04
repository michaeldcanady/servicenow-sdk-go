import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_NEW_PER_NIGHT, decideNight } from "./night.ts";

const now = new Date("2026-12-05T06:00:00Z");
const recent = new Date("2026-12-05T01:00:00Z");

describe("decideNight", () => {
  it("runs with the full allowance when the backlog is small", () => {
    assert.deepEqual(decideNight({ now, lastMainCommit: recent, openCandidates: 0 }), { run: true, limit: MAX_NEW_PER_NIGHT });
  });

  it("shrinks the allowance near the open-candidate cap", () => {
    assert.deepEqual(decideNight({ now, lastMainCommit: recent, openCandidates: 9 }), { run: true, limit: 1 });
  });

  it("pauses at the cap", () => {
    const decision = decideNight({ now, lastMainCommit: recent, openCandidates: 10 });
    assert.equal(decision.run, false);
  });

  it("skips a night when main is quiet", () => {
    const decision = decideNight({ now, lastMainCommit: new Date("2026-12-04T04:00:00Z"), openCandidates: 0 });
    assert.equal(decision.run, false);
  });

  it("runs when the last commit is just inside the window", () => {
    const decision = decideNight({ now, lastMainCommit: new Date("2026-12-04T05:30:00Z"), openCandidates: 0 });
    assert.equal(decision.run, true);
  });

  it("skips when it can't find the last commit", () => {
    assert.equal(decideNight({ now, lastMainCommit: undefined, openCandidates: 0 }).run, false);
  });
});
