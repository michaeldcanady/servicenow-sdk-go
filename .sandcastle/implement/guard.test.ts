import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { guardChanges } from "./guard.ts";

describe("guardChanges", () => {
  it("allows ordinary changes without human review", () => {
    assert.deepEqual(guardChanges(["tableapi/table_request_builder.go", "README.md"]), { kind: "allow", humanReview: false });
  });

  it("allows a change under a human-review path and marks it", () => {
    assert.deepEqual(guardChanges(["core/base_model.go", "CLAUDE.md"]), { kind: "allow", humanReview: true });
  });

  it("refuses any change to a workflow file and names the file", () => {
    const result = guardChanges(["core/base_model.go", ".github/workflows/ci.yml"]);
    assert.equal(result.kind, "refuse");
    assert.match(result.kind === "refuse" ? result.reason : "", /\.github\/workflows\/ci\.yml/);
  });

  it("allows an empty change list, which the outcome check handles separately", () => {
    assert.deepEqual(guardChanges([]), { kind: "allow", humanReview: false });
  });
});
