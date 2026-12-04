import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { judgeAddress, type VerdictInput } from "./verdict.ts";

const ok: VerdictInput = {
  stdout: "done <promise>COMPLETE</promise>",
  messages: ["fix: handle nil\n\nAddress-Round: 1"],
  paths: ["tableapi/x.go"],
  trailer: "Address-Round: 1",
};

describe("judgeAddress", () => {
  it("pushes finished work that carries the trailer", () => {
    assert.deepEqual(judgeAddress(ok), { push: true, humanReview: false });
  });

  it("reports a declined run with its reason", () => {
    const verdict = judgeAddress({ ...ok, stdout: "<promise>DECLINED</promise><reason> Finding 1 is wrong. </reason>" });
    assert.deepEqual(verdict, { push: false, reason: "Finding 1 is wrong." });
  });

  it("refuses a run that never finished", () => {
    assert.equal(judgeAddress({ ...ok, stdout: "ran out of turns" }).push, false);
  });

  it("refuses a finished run with no commit", () => {
    assert.equal(judgeAddress({ ...ok, messages: [] }).push, false);
  });

  it("refuses commits that lack this round's trailer", () => {
    const verdict = judgeAddress({ ...ok, messages: ["fix: x"] });
    assert.equal(verdict.push, false);
    const wrongRound = judgeAddress({ ...ok, messages: ["fix: x\n\nAddress-Round: 2"] });
    assert.equal(wrongRound.push, false);
  });

  it("refuses a change to a workflow file", () => {
    assert.equal(judgeAddress({ ...ok, paths: [".github/workflows/ci.yml"] }).push, false);
  });

  it("flags a change that needs human review", () => {
    assert.deepEqual(judgeAddress({ ...ok, paths: ["CLAUDE.md"] }), { push: true, humanReview: true });
  });
});
