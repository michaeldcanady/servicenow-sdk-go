import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { issueOfBranch } from "./closeout.ts";

describe("issueOfBranch", () => {
  it("reads the issue number from an agent branch", () => {
    assert.equal(issueOfBranch("agent/issue-12"), 12);
  });

  it("returns undefined for any other branch", () => {
    for (const branch of ["main", "chore/x", "agent/issue-", "agent/issue-x", "agent/issue-0", "agent/issue-1.5"]) {
      assert.equal(issueOfBranch(branch), undefined, branch);
    }
  });
});
