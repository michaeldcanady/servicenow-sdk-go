import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { branchFor } from "./branch.ts";

describe("branchFor", () => {
  it("names the branch after the issue", () => {
    assert.equal(branchFor(42), "agent/issue-42");
  });

  it("rejects a number that can't be an issue", () => {
    for (const bad of [0, -1, 1.5, Number.NaN]) {
      assert.throws(() => branchFor(bad), /positive integer/);
    }
  });
});
