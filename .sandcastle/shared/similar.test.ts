import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isDuplicate, similarity } from "./similar.ts";

describe("similarity", () => {
  it("scores identical titles 1 and unrelated titles 0", () => {
    assert.equal(similarity("Deepen the table module", "deepen table module"), 1);
    assert.equal(similarity("Deepen table module", "Rename credentials package"), 0);
  });

  it("ignores a leading tag and punctuation", () => {
    assert.equal(similarity("[Refactor] Merge error sentinels", "merge error sentinels!"), 1);
  });

  it("returns 0 for an empty title", () => {
    assert.equal(similarity("", "anything"), 0);
  });
});

describe("isDuplicate", () => {
  it("flags a reworded repeat", () => {
    assert.equal(isDuplicate("Merge the duplicated error sentinels", ["Merge duplicated error sentinels in tableapi"]), true);
  });

  it("allows a different idea", () => {
    assert.equal(isDuplicate("Split the credentials package", ["Merge duplicated error sentinels"]), false);
  });

  it("allows anything when nothing exists", () => {
    assert.equal(isDuplicate("x", []), false);
  });
});
